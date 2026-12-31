const crypto = require("crypto");
const { normalizePlan } = require("./plans");

// Server-authoritative paid-only pricing catalog (paise / cents).
// Creator: ₹299 / $12 | Pro: ₹799 / $29 | Agency: ₹2,499 / $79 (Yearly saves 20%).
const PLAN_CATALOG = {
  creator: {
    monthly: { INR: 29900, USD: 1200 },
    yearly:  { INR: 287000, USD: 11500 },
  },
  pro: {
    monthly: { INR: 79900, USD: 2900 },
    yearly:  { INR: 767000, USD: 27800 },
  },
  agency: {
    monthly: { INR: 249900, USD: 7900 },
    yearly:  { INR: 2399000, USD: 75800 },
  },
};

function resolveGateway({ currency = "INR", countryCode = "IN" } = {}) {
  const curr = String(currency).toUpperCase();
  if (curr === "INR" || String(countryCode).toUpperCase() === "IN") {
    return { provider: "razorpay", currency: "INR" };
  }
  return { provider: "stripe", currency: "USD" };
}

function getServerPrice({ plan, billingCycle = "monthly", currency = "INR" }) {
  const normalized = normalizePlan(plan);
  const tier = PLAN_CATALOG[normalized];
  if (!tier) throw new Error("Please select a valid paid plan.");
  const cycle = billingCycle === "yearly" ? "yearly" : "monthly";
  const curr = String(currency).toUpperCase() === "USD" ? "USD" : "INR";
  return {
    plan: normalized,
    billingCycle: cycle,
    currency: curr,
    amountSmallestUnit: tier[cycle][curr],
  };
}

function verifyRazorpayWebhookSignature(rawBody, signature, webhookSecret) {
  if (!rawBody || !signature || !webhookSecret) return false;
  const expected = crypto.createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(String(signature), "hex");
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function verifyStripeWebhookSignature(rawBody, stripeSignatureHeader, webhookSecret, toleranceSec = 300) {
  if (!rawBody || !stripeSignatureHeader || !webhookSecret) return false;
  const parts = String(stripeSignatureHeader).split(",").reduce((acc, item) => {
    const [k, v] = item.split("=");
    if (k && v) acc[k.trim()] = v.trim();
    return acc;
  }, {});
  if (!parts.t || !parts.v1) return false;
  const timestamp = Number(parts.t);
  if (!Number.isFinite(timestamp) || Math.abs(Math.floor(Date.now() / 1000) - timestamp) > toleranceSec) {
    return false;
  }
  const signedPayload = `${parts.t}.${Buffer.isBuffer(rawBody) ? rawBody.toString("utf8") : rawBody}`;
  const expected = crypto.createHmac("sha256", webhookSecret).update(signedPayload).digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(parts.v1, "hex");
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function computeDeterministicExpiry(currentExpiresAt, billingCycle, now = new Date()) {
  const base = currentExpiresAt && new Date(currentExpiresAt) > now ? new Date(currentExpiresAt) : new Date(now);
  const days = billingCycle === "yearly" ? 365 : 30;
  return new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
}

module.exports = {
  PLAN_CATALOG,
  resolveGateway,
  getServerPrice,
  verifyRazorpayWebhookSignature,
  verifyStripeWebhookSignature,
  computeDeterministicExpiry,
};
