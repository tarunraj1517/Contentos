const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");

const auth = require("../lib/auth");
const plans = require("../lib/plans");
const billing = require("../lib/billing");
const queue = require("../lib/queue");
const retention = require("../lib/retention");

test("auth: scrypt password hash & verification", () => {
  const hash = auth.hashPassword("SuperSecret123!");
  assert.ok(hash.startsWith("scrypt$"));
  assert.equal(auth.verifyPassword("SuperSecret123!", hash), true);
  assert.equal(auth.verifyPassword("WrongPassword!", hash), false);
});

test("auth: OTP generation & constant-time hash verification", () => {
  const otp = auth.generateOtp();
  assert.match(otp.code, /^\d{6}$/);
  assert.equal(auth.verifyOtpHash(otp.code, otp.hash), true);
  assert.equal(auth.verifyOtpHash("000000", otp.hash), otp.code === "000000");
});

test("plans: normalizes legacy starter -> creator and enforces paid-only limits", () => {
  assert.equal(plans.normalizePlan("starter"), "creator");
  const free = plans.getPlanLimits("free");
  const creator = plans.getPlanLimits("creator");
  const agency = plans.getPlanLimits("agency");
  assert.equal(free.monthlyProcessingMin, 0);
  assert.equal(free.concurrentJobs, 0);
  assert.equal(creator.monthlyProcessingMin, 120);
  assert.equal(creator.watermark, false);
  assert.equal(agency.monthlyProcessingMin, 1500);
  assert.equal(plans.hasFeature("creator", "advancedTimeline"), true);
  assert.equal(plans.hasFeature("free", "team"), false);
});

test("billing: routes India to Razorpay (₹299/₹799/₹2499) and Global to Stripe ($12/$29/$79)", () => {
  assert.deepEqual(billing.resolveGateway({ currency: "INR" }), { provider: "razorpay", currency: "INR" });
  assert.deepEqual(billing.resolveGateway({ currency: "USD", countryCode: "US" }), { provider: "stripe", currency: "USD" });

  const creatorInr = billing.getServerPrice({ plan: "creator", billingCycle: "monthly", currency: "INR" });
  assert.equal(creatorInr.amountSmallestUnit, 29900);
  const proUsd = billing.getServerPrice({ plan: "pro", billingCycle: "monthly", currency: "USD" });
  assert.equal(proUsd.amountSmallestUnit, 2900);

  const raw = Buffer.from(JSON.stringify({ event: "payment.captured" }));
  const secret = "whsec_test_123";
  const rzpSig = crypto.createHmac("sha256", secret).update(raw).digest("hex");
  assert.equal(billing.verifyRazorpayWebhookSignature(raw, rzpSig, secret), true);
  assert.equal(billing.verifyRazorpayWebhookSignature(raw, "00".repeat(32), secret), false);

  const ts = Math.floor(Date.now() / 1000);
  const stripeSig = crypto.createHmac("sha256", secret).update(`${ts}.${raw.toString("utf8")}`).digest("hex");
  assert.equal(billing.verifyStripeWebhookSignature(raw, `t=${ts},v1=${stripeSig}`, secret), true);
  assert.equal(billing.verifyStripeWebhookSignature(raw, `t=${ts - 9999},v1=${stripeSig}`, secret), false);
});

test("queue: enforces per-plan concurrentJobs limit and idempotency", async () => {
  const store = [];
  const FakeJobQueue = {
    async findOne(q) {
      return store.find((j) => Object.entries(q).every(([k, v]) => j[k] === v)) || null;
    },
    async countDocuments(q) {
      return store.filter((j) => j.userId === q.userId && q.status.$in.includes(j.status)).length;
    },
    async create(doc) {
      store.push(doc);
      return doc;
    },
  };

  const creatorUser = { _id: "u1", email: "creator@example.com", plan: "creator" };
  const first = await queue.enqueueJob({
    JobQueue: FakeJobQueue,
    user: creatorUser,
    type: "ai_detect_clips",
    idempotencyKey: "idem-1",
  });
  assert.equal(first.deduplicated, false);

  const dup = await queue.enqueueJob({
    JobQueue: FakeJobQueue,
    user: creatorUser,
    type: "ai_detect_clips",
    idempotencyKey: "idem-1",
  });
  assert.equal(dup.deduplicated, true);
  assert.equal(dup.job.jobId, first.job.jobId);

  // Second distinct job allowed on creator (limit=2)
  await queue.enqueueJob({ JobQueue: FakeJobQueue, user: creatorUser, type: "render_clips" });

  // Third distinct job on creator throws 429 CONCURRENCY_LIMIT
  await assert.rejects(
    () => queue.enqueueJob({ JobQueue: FakeJobQueue, user: creatorUser, type: "edit_clip" }),
    (err) => err.statusCode === 429 && err.code === "CONCURRENCY_LIMIT"
  );
});

test("retention: computes 24h post-download and 72h un-downloaded expiry accurately", () => {
  const created = new Date("2026-12-31T00:00:00.000Z");
  const dlAt = new Date("2026-12-31T06:00:00.000Z");

  const expUnused = retention.computeClipExpiresAt({ downloaded: false }, created);
  assert.equal(expUnused.getTime() - created.getTime(), retention.HOURS_72_MS);

  const expDownloaded = retention.computeClipExpiresAt({ downloaded: true, downloadedAt: dlAt }, created);
  assert.equal(expDownloaded.getTime() - dlAt.getTime(), retention.HOURS_24_MS);
});
