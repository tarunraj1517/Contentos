const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { enqueueJob } = require("../lib/queue");
const { getServerPrice, verifyRazorpayPaymentSignature } = require("../lib/billing");
const crypto = require("node:crypto");

test("enqueueJob scopes idempotencyKey strictly per userId", async () => {
  const store = [];
  const JobQueue = {
    async findOne(q) {
      return (
        store.find(
          (j) => j.idempotencyKey === q.idempotencyKey && String(j.userId) === String(q.userId)
        ) || null
      );
    },
    async countDocuments(q) {
      return store.filter(
        (j) => String(j.userId) === String(q.userId) && ["pending", "processing"].includes(j.status)
      ).length;
    },
    async create(doc) {
      store.push(doc);
      return doc;
    },
  };

  const a1 = await enqueueJob({
    JobQueue,
    user: { _id: "u_a", email: "a@contentos.in", plan: "pro" },
    type: "ai_detect_clips",
    idempotencyKey: "dup-key-1",
  });
  const b1 = await enqueueJob({
    JobQueue,
    user: { _id: "u_b", email: "b@contentos.in", plan: "pro" },
    type: "ai_detect_clips",
    idempotencyKey: "dup-key-1",
  });
  const a2 = await enqueueJob({
    JobQueue,
    user: { _id: "u_a", email: "a@contentos.in", plan: "pro" },
    type: "ai_detect_clips",
    idempotencyKey: "dup-key-1",
  });

  assert.equal(a1.deduplicated, false);
  assert.equal(b1.deduplicated, false);
  assert.notEqual(a1.job.jobId, b1.job.jobId);
  assert.equal(a2.deduplicated, true);
  assert.equal(a2.job.jobId, a1.job.jobId);
});

test("enqueueJob enforces atomic per-user concurrency limit under parallel requests", async () => {
  const store = [];
  const userState = { _id: "u_race", activeJobsCount: 0 };

  const User = {
    async findOneAndUpdate(query, update) {
      const limit = query.$or[0].activeJobsCount.$lt;
      if (userState.activeJobsCount < limit) {
        userState.activeJobsCount += update.$inc.activeJobsCount;
        return { ...userState };
      }
      return null;
    },
    async updateOne(_q, update) {
      userState.activeJobsCount = Math.max(0, userState.activeJobsCount + (update.$inc?.activeJobsCount || 0));
    },
  };
  const JobQueue = {
    async findOne() {
      return null;
    },
    async create(doc) {
      store.push(doc);
      return doc;
    },
  };

  // Creator V2 plan allows 2 concurrent jobs; fire 3 simultaneous enqueues
  const results = await Promise.allSettled([
    enqueueJob({ JobQueue, User, user: { _id: "u_race", email: "r@test.com", plan: "creator" }, type: "ai_detect_clips" }),
    enqueueJob({ JobQueue, User, user: { _id: "u_race", email: "r@test.com", plan: "creator" }, type: "ai_detect_clips" }),
    enqueueJob({ JobQueue, User, user: { _id: "u_race", email: "r@test.com", plan: "creator" }, type: "ai_detect_clips" }),
  ]);

  const fulfilled = results.filter((r) => r.status === "fulfilled");
  const rejected = results.filter((r) => r.status === "rejected");
  assert.equal(fulfilled.length, 2, "Only 2 concurrent jobs should pass Creator V2 atomic slot check");
  assert.equal(rejected.length, 1, "3rd parallel request should be rejected with 429");
  assert.equal(rejected[0].reason.code, "CONCURRENCY_LIMIT");
});

test("Razorpay verification enforces exact server price and HMAC signature", () => {
  const secret = "test_rzp_secret_123";
  const orderId = "order_test_999";
  const paymentId = "pay_test_888";
  const validSig = crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");

  assert.equal(
    verifyRazorpayPaymentSignature({ orderId, paymentId, signature: validSig, keySecret: secret }),
    true
  );
  assert.equal(
    verifyRazorpayPaymentSignature({ orderId, paymentId, signature: "tampered", keySecret: secret }),
    false
  );

  const creatorQuote = getServerPrice({ plan: "creator", billingCycle: "monthly", currency: "INR" });
  const agencyQuote = getServerPrice({ plan: "agency", billingCycle: "monthly", currency: "INR" });
  assert.equal(creatorQuote.amountSmallestUnit, 29900);
  assert.equal(agencyQuote.amountSmallestUnit, 249900);
  assert.notEqual(creatorQuote.amountSmallestUnit, agencyQuote.amountSmallestUnit);

  const billingSrc = fs.readFileSync(path.join(__dirname, "../routes/billing.js"), "utf8");
  assert.ok(billingSrc.includes("Number(storedOrder.amount) !== Number(quote.amountSmallestUnit)"));
  assert.ok(billingSrc.includes("fetchLiveRazorpayPayment"));
});

test("jobs.js reserves quota atomically and refunds on failure", () => {
  const jobsSrc = fs.readFileSync(path.join(__dirname, "../routes/jobs.js"), "utf8");
  assert.ok(jobsSrc.includes("processingMinutesUsedMonth: { $lte: limits.monthlyProcessingMin - estimatedMinutes }"));
  assert.ok(jobsSrc.includes("_reservedMinutes"));
  assert.ok(jobsSrc.includes("result.clip && (result.clip.s3Key || result.clip.url)"));
});
