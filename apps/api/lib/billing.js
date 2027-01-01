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


function verifyRazorpayPaymentSignature({ orderId, paymentId, signature, keySecret }) {
  if (!orderId || !paymentId || !signature || !keySecret) return false;
  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(String(signature), "hex");
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function createLiveRazorpayOrder({ user, quote, keyId, keySecret }) {
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const receipt = `cos_${String(user._id).slice(-8)}_${Date.now()}`.slice(0, 40);
  const resp = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: quote.amountSmallestUnit,
      currency: quote.currency,
      receipt,
      notes: {
        userId: String(user._id),
        userEmail: String(user.email || ""),
        plan: quote.plan,
        billingCycle: quote.billingCycle,
      },
    }),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !data.id) {
    throw new Error(data?.error?.description || `Razorpay order creation failed (${resp.status})`);
  }
  return data;
}

async function createLiveStripeCheckoutSession({ user, quote, secretKey, frontendUrl }) {
  const baseUrl = String(frontendUrl || "http://localhost:3000").split(",")[0].trim().replace(/\/+$/, "");
  const params = new URLSearchParams();
  params.set("mode", "payment");
  params.set("success_url", `${baseUrl}/dashboard/billing?checkout=success`);
  params.set("cancel_url", `${baseUrl}/dashboard/billing?checkout=cancelled`);
  if (user.email) params.set("customer_email", user.email);
  params.set("line_items[0][price_data][currency]", quote.currency.toLowerCase());
  params.set("line_items[0][price_data][unit_amount]", String(quote.amountSmallestUnit));
  params.set("line_items[0][price_data][product_data][name]", `ContentOS ${quote.plan.toUpperCase()} (${quote.billingCycle})`);
  params.set("line_items[0][quantity]", "1");
  params.set("metadata[userId]", String(user._id));
  params.set("metadata[plan]", quote.plan);
  params.set("metadata[billingCycle]", quote.billingCycle);

  const resp = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !data.id) {
    throw new Error(data?.error?.message || `Stripe session creation failed (${resp.status})`);
  }
  return data;
}


async function fetchLiveRazorpayPayment({ paymentId, keyId, keySecret }) {
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const resp = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    method: "GET",
    headers: { Authorization: `Basic ${auth}` },
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !data.id) {
    throw new Error(data?.error?.description || `Razorpay payment lookup failed (${resp.status})`);
  }
  return data;
}

module.exports = {
  PLAN_CATALOG,
  resolveGateway,
  getServerPrice,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  verifyStripeWebhookSignature,
  createLiveRazorpayOrder,
  createLiveStripeCheckoutSession,
  computeDeterministicExpiry,
  fetchLiveRazorpayPayment,
};
