const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const {
  hashPassword,
  verifyPassword,
  generateOtp,
  verifyOtpHash,
  constantTimeCompare,
} = require("../lib/auth");
const { safeRedirectPath, isPrivateIp } = require("../lib/security");
const {
  getServerPrice,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  verifyStripeWebhookSignature,
  computeDeterministicExpiry,
} = require("../lib/billing");

const API_ROOT = path.resolve(__dirname, "..");
const WORKER_ROOT = path.resolve(__dirname, "../../worker");

test("1. Auth password hashing uses scrypt and rejects weak/wrong passwords", () => {
  assert.throws(() => hashPassword("short"), /at least 8 characters/i);
  const hashed = hashPassword("Splicen#2027Strong");
  assert.ok(hashed.startsWith("scrypt$"));
  assert.equal(verifyPassword("Splicen#2027Strong", hashed), true);
  assert.equal(verifyPassword("WrongPassword123", hashed), false);
  assert.equal(verifyPassword("", hashed), false);
});

test("2. OTP generation produces 6-digit code and timing-safe hash check", () => {
  const otp = generateOtp();
  assert.match(otp.code, /^\d{6}$/);
  assert.equal(verifyOtpHash(otp.code, otp.hash), true);
  assert.equal(verifyOtpHash("000000", otp.hash), otp.code === "000000");
  assert.ok(otp.expiresAt.getTime() > Date.now());
  assert.equal(constantTimeCompare("abc123", "abc123"), true);
  assert.equal(constantTimeCompare("abc123", "abc124"), false);
});

test("3. Auth routes prevent verified-user data leak, rotate session on pw change, and clear cross-site cookie", () => {
  const authSrc = fs.readFileSync(path.join(API_ROOT, "routes/auth.js"), "utf8");
  assert.equal(
    /if\s*\(user\.emailVerified\)\s*return\s+res\.status\(200\)\.json\(\{\s*user:\s*serializeUser/.test(authSrc),
    false,
    "POST /verify-otp must NOT leak serializeUser(user) for already-verified emails"
  );
  assert.match(authSrc, /change-password[\s\S]*rotateSession\(req,\s*user\)/);
  assert.match(authSrc, /clearCookie\("connect\.sid",\s*\{[\s\S]*sameSite:/);
});

test("4. Billing server pricing & Razorpay/Stripe HMAC signature checks", () => {
  const creatorInr = getServerPrice({ plan: "creator", billingCycle: "monthly", currency: "INR" });
  const proInr = getServerPrice({ plan: "pro", billingCycle: "monthly", currency: "INR" });
  const agencyInr = getServerPrice({ plan: "agency", billingCycle: "monthly", currency: "INR" });
  assert.equal(creatorInr.amountSmallestUnit, 29900);
  assert.equal(proInr.amountSmallestUnit, 79900);
  assert.equal(agencyInr.amountSmallestUnit, 249900);
  assert.throws(() => getServerPrice({ plan: "free", billingCycle: "monthly", currency: "INR" }));

  const secret = "test_rzp_secret_123";
  const orderId = "order_test_001";
  const paymentId = "pay_test_001";
  const validSig = crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  assert.equal(verifyRazorpayPaymentSignature({ orderId, paymentId, signature: validSig, keySecret: secret }), true);
  assert.equal(verifyRazorpayPaymentSignature({ orderId, paymentId, signature: "0".repeat(64), keySecret: secret }), false);

  const rawBody = Buffer.from(JSON.stringify({ event: "payment.captured" }));
  const whSig = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  assert.equal(verifyRazorpayWebhookSignature(rawBody, whSig, secret), true);
  assert.equal(verifyRazorpayWebhookSignature(rawBody, "deadbeef", secret), false);

  const ts = Math.floor(Date.now() / 1000);
  const stripeSig = crypto.createHmac("sha256", secret).update(`${ts}.${rawBody.toString("utf8")}`).digest("hex");
  assert.equal(verifyStripeWebhookSignature(rawBody, `t=${ts},v1=${stripeSig}`, secret), true);
  assert.equal(verifyStripeWebhookSignature(rawBody, `t=${ts - 999},v1=${stripeSig}`, secret), false);

  const exp = computeDeterministicExpiry(null, "monthly", new Date("2027-01-01T00:00:00Z"));
  assert.equal(exp.toISOString(), "2027-01-31T00:00:00.000Z");

  // Multi-origin FRONTEND_URL guard in Stripe checkout
  const billingLib = fs.readFileSync(path.join(API_ROOT, "lib/billing.js"), "utf8");
  assert.match(billingLib, /split\(","\)\[0\]/);
});

test("5. Security helpers block open redirects and private/AWS-metadata SSRF IPs", () => {
  assert.equal(safeRedirectPath("/dashboard/ai-studio"), "/dashboard/ai-studio");
  assert.equal(safeRedirectPath("//evil.com/phish", "/dashboard"), "/dashboard");
  assert.equal(safeRedirectPath("https://evil.com", "/dashboard"), "/dashboard");
  assert.equal(safeRedirectPath("/\\evil.com", "/dashboard"), "/dashboard");

  assert.equal(isPrivateIp("127.0.0.1"), true);
  assert.equal(isPrivateIp("169.254.169.254"), true); // AWS EC2 IMDS
  assert.equal(isPrivateIp("10.0.0.5"), true);
  assert.equal(isPrivateIp("172.31.39.147"), true);
  assert.equal(isPrivateIp("192.168.1.1"), true);
  assert.equal(isPrivateIp("::1"), true);
  assert.equal(isPrivateIp("1.1.1.1"), false);
});

test("6. Projects verify BrandKit ownership & Admin escapes search regex", () => {
  const projSrc = fs.readFileSync(path.join(API_ROOT, "routes/projects.js"), "utf8");
  assert.match(projSrc, /BrandKit\.findOne\(\{\s*_id:.*userId:\s*req\.authUser\._id/);

  const adminSrc = fs.readFileSync(path.join(API_ROOT, "routes/admin.js"), "utf8");
  assert.match(adminSrc, /safeQ/);
});

test("7. Worker clipService declares tightMaster outside try and captionTranslation puts gpt-oss-120b first", () => {
  if (!fs.existsSync(path.join(WORKER_ROOT, "clipService.js"))) return;
  const clipSrc = fs.readFileSync(path.join(WORKER_ROOT, "clipService.js"), "utf8");
  assert.match(clipSrc, /let tightMaster = null;\s*try\s*\{/);

  const transSrc = fs.readFileSync(path.join(WORKER_ROOT, "captionTranslationService.js"), "utf8");
  assert.match(transSrc, /const MODELS = \["openai\/gpt-oss-120b"/);
});

test("8. Performance guards: clips presign cache & workspace DB projections", () => {
  const clipsSrc = fs.readFileSync(path.join(API_ROOT, "routes/clips.js"), "utf8");
  assert.match(clipsSrc, /getCachedPreviewUrl/);
  const wsSrc = fs.readFileSync(path.join(API_ROOT, "routes/workspace.js"), "utf8");
  assert.match(wsSrc, /\.select\(/);
  assert.match(wsSrc, /\.limit\(/);
});
