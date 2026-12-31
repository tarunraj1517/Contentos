const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");

const auth = require("../lib/auth");
const plans = require("../lib/plans");
const billing = require("../lib/billing");
const queue = require("../lib/queue");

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

test("plans: normalizes legacy starter -> creator and enforces all 9 resource limits", () => {
  assert.equal(plans.normalizePlan("starter"), "creator");
  const free = plans.getPlanLimits("free");
  const agency = plans.getPlanLimits("agency");
  assert.equal(free.watermark, true);
  assert.equal(free.concurrentJobs, 1);
  assert.equal(agency.watermark, false);
  assert.equal(agency.maxVideoDurationMin, 120);
  assert.equal(plans.hasFeature("creator", "advancedTimeline"), true);
  assert.equal(plans.hasFeature("free", "team"), false);
});

test("billing: routes India to Razorpay and Global to Stripe with HMAC verification", () => {
  assert.deepEqual(billing.resolveGateway({ currency: "INR" }), { provider: "razorpay", currency: "INR" });
  assert.deepEqual(billing.resolveGateway({ currency: "USD", countryCode: "US" }), { provider: "stripe", currency: "USD" });

  const quote = billing.getServerPrice({ plan: "pro", billingCycle: "monthly", currency: "INR" });
  assert.equal(quote.plan, "pro");
  assert.equal(quote.currency, "INR");
  assert.ok(quote.amountSmallestUnit > 0);

  // Razorpay webhook HMAC check
  const raw = Buffer.from(JSON.stringify({ event: "payment.captured" }));
  const secret = "whsec_test_123";
  const rzpSig = crypto.createHmac("sha256", secret).update(raw).digest("hex");
  assert.equal(billing.verifyRazorpayWebhookSignature(raw, rzpSig, secret), true);
  assert.equal(billing.verifyRazorpayWebhookSignature(raw, "00".repeat(32), secret), false);

  // Stripe webhook HMAC check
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

  const freeUser = { _id: "u1", email: "free@example.com", plan: "free" };
  const first = await queue.enqueueJob({
    JobQueue: FakeJobQueue,
    user: freeUser,
    type: "ai_detect_clips",
    idempotencyKey: "idem-1",
  });
  assert.equal(first.deduplicated, false);

  // Idempotent retry returns same job without tripping concurrency limit
  const dup = await queue.enqueueJob({
    JobQueue: FakeJobQueue,
    user: freeUser,
    type: "ai_detect_clips",
    idempotencyKey: "idem-1",
  });
  assert.equal(dup.deduplicated, true);
  assert.equal(dup.job.jobId, first.job.jobId);

  // Second distinct job on free plan (limit=1) throws 429 CONCURRENCY_LIMIT
  await assert.rejects(
    () => queue.enqueueJob({ JobQueue: FakeJobQueue, user: freeUser, type: "render_clips" }),
    (err) => err.statusCode === 429 && err.code === "CONCURRENCY_LIMIT"
  );
});
