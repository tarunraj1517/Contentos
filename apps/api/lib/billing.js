const crypto = require("crypto");
const { normalizePlan } = require("./plans");

// Server-authoritative pricing catalog (replace TBD figures after final unit-economics check).
// Never trust prices sent from the frontend.
const PLAN_CATALOG = {
  creator: {
    monthly: { INR: 99900, USD: 1900 },   // paise / cents
    yearly:  { INR: 959000, USD: 18000 },
  },
  pro: {
    monthly: { INR: 249900, USD: 4900 },
    yearly:  { INR: 2399000, USD: 46800 },
  },
  agency: {
    monthly: { INR: 699900, USD: 12900 },
    yearly:  { INR: 6719000, USD: 123600 },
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
  if (!tier) throw new Error(`Invalid paid plan: ${plan}`);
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
