const express = require("express");
const { requireAuth } = require("../lib/auth");
const { getPlanLimits, normalizePlan, PLAN_LIMITS } = require("../lib/plans");
const { sanitizeUserError, recordErrorEvent } = require("../lib/errorHandler");
const {
  PLAN_CATALOG,
  resolveGateway,
  getServerPrice,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  verifyStripeWebhookSignature,
  createLiveRazorpayOrder,
  createLiveStripeCheckoutSession,
  computeDeterministicExpiry,
} = require("../lib/billing");

function createBillingRouter({ User, Payment, Subscription, ErrorEvent, createRazorpayOrder, createStripeSession }) {
  const router = express.Router();

  // GET /api/billing/summary — Current plan, usage, catalog, and payment history
  router.get("/summary", requireAuth(User), async (req, res, next) => {
    try {
      const user = req.authUser;
      const plan = normalizePlan(user.plan);
      const limits = getPlanLimits(plan);
      const payments = await Payment.find({ userEmail: user.email })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean();

      return res.json({
        plan,
        limits,
        billingCycle: user.billingCycle || "monthly",
        billingProvider: user.billingProvider || null,
        planExpiresAt: user.planExpiresAt || null,
        currencyPreference: user.currencyPreference || "INR",
        usage: {
          processingMinutesUsedMonth: user.processingMinutesUsedMonth || 0,
          clipsUsedMonth: user.clipsUsedMonth || 0,
          storageBytesUsed: user.storageBytesUsed || 0,
        },
        catalog: PLAN_CATALOG,
        planLimits: PLAN_LIMITS,
        payments,
      });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/billing/checkout — Unified India (Razorpay) + International (Stripe) checkout
  router.post("/checkout", express.json({ limit: "1mb" }), requireAuth(User), async (req, res) => {
    try {
      const { plan, billingCycle = "monthly", currency, countryCode } = req.body || {};
      const gateway = resolveGateway({
        currency: currency || req.authUser.currencyPreference || "INR",
        countryCode: countryCode || (currency === "USD" ? "US" : "IN"),
      });

      const quote = getServerPrice({ plan, billingCycle, currency: gateway.currency });

      if (gateway.provider === "razorpay") {
        const keyId = process.env.RAZORPAY_KEY_ID || "";
        const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
        const configured = Boolean(keyId && keySecret);
        if (!configured) {
          await recordErrorEvent({
            ErrorEvent,
            source: "billing",
            route: "/api/billing/checkout",
            method: "POST",
            statusCode: 503,
            userEmail: req.authUser.email,
            technicalMessage: "RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET is not configured on Render for INR checkout.",
            userMessage: "Online checkout is temporarily unavailable. Please try again shortly.",
          });
        }
        const order =
          typeof createRazorpayOrder === "function"
            ? await createRazorpayOrder({ user: req.authUser, quote })
            : configured
              ? await createLiveRazorpayOrder({ user: req.authUser, quote, keyId, keySecret })
              : { id: `order_stub_${Date.now()}`, amount: quote.amountSmallestUnit, currency: quote.currency };

        return res.json({
          provider: "razorpay",
          order,
          quote,
          keyId,
          prefill: {
            name: req.authUser.name || "",
            email: req.authUser.email || "",
          },
          configured,
        });
      }

      const configured = Boolean(process.env.STRIPE_SECRET_KEY);
      if (!configured) {
        await recordErrorEvent({
          ErrorEvent,
          source: "billing",
          route: "/api/billing/checkout",
          method: "POST",
          statusCode: 503,
          userEmail: req.authUser.email,
          technicalMessage: "STRIPE_SECRET_KEY is not configured on Render for USD checkout.",
          userMessage: "Online checkout is temporarily unavailable. Please try again shortly.",
        });
      }

      const session =
        typeof createStripeSession === "function"
          ? await createStripeSession({ user: req.authUser, quote })
          : configured
            ? await createLiveStripeCheckoutSession({
                user: req.authUser,
                quote,
                secretKey: process.env.STRIPE_SECRET_KEY,
                frontendUrl: process.env.FRONTEND_URL,
              })
            : { id: `cs_stub_${Date.now()}`, url: "" };

      return res.json({
        provider: "stripe",
        sessionId: session.id,
        checkoutUrl: session.url,
        quote,
        configured,
      });
    } catch (err) {
      const userMsg = sanitizeUserError(err.message, "billing");
      await recordErrorEvent({
        ErrorEvent,
        source: "billing",
        route: "/api/billing/checkout",
        method: "POST",
        statusCode: 400,
        userEmail: req.authUser?.email || "",
        technicalMessage: err.message,
        userMessage: userMsg,
      });
      return res.status(400).json({ error: userMsg });
    }
  });


  // POST /api/billing/verify/razorpay — Instant signature verification + plan activation after Razorpay popup
  router.post("/verify/razorpay", express.json({ limit: "1mb" }), requireAuth(User), async (req, res) => {
    try {
      const {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        plan,
        billingCycle = "monthly",
      } = req.body || {};

      const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
      const valid = verifyRazorpayPaymentSignature({
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
        keySecret,
      });

      if (!valid) {
        await recordErrorEvent({
          ErrorEvent,
          source: "billing",
          route: "/api/billing/verify/razorpay",
          method: "POST",
          statusCode: 400,
          userEmail: req.authUser.email,
          technicalMessage: `Razorpay signature verification failed for order ${razorpay_order_id || "unknown"}`,
          userMessage: "We could not verify your payment signature. If money was deducted, please contact support.",
        });
        return res.status(400).json({
          error: "We could not verify your payment. If your account was charged, please contact support for instant activation.",
        });
      }

      const quote = getServerPrice({ plan, billingCycle, currency: "INR" });
      const existing = await Payment.findOne({ providerPaymentId: razorpay_payment_id });
      if (existing && existing.status === "fulfilled") {
        return res.json({
          ok: true,
          idempotent: true,
          plan: req.authUser.plan,
          planExpiresAt: req.authUser.planExpiresAt,
        });
      }

      const user = await User.findById(req.authUser._id);
      if (!user) return res.status(404).json({ error: "Account not found." });

      const targetExpiry = computeDeterministicExpiry(user.planExpiresAt, quote.billingCycle);
      user.plan = quote.plan;
      user.lastPaidPlan = quote.plan;
      user.billingCycle = quote.billingCycle;
      user.billingProvider = "razorpay";
      user.planExpiresAt = targetExpiry;
      user.processingMinutesUsedMonth = 0;
      user.lastUsageResetAt = new Date();
      await user.save();

      await Payment.findOneAndUpdate(
        { providerPaymentId: razorpay_payment_id },
        {
          $set: {
            userEmail: user.email,
            amount: quote.amountSmallestUnit,
            currency: "INR",
            plan: quote.plan,
            status: "fulfilled",
          },
        },
        { upsert: true }
      );

      return res.json({
        ok: true,
        plan: user.plan,
        planExpiresAt: user.planExpiresAt,
      });
    } catch (err) {
      const userMsg = sanitizeUserError(err.message, "billing");
      await recordErrorEvent({
        ErrorEvent,
        source: "billing",
        route: "/api/billing/verify/razorpay",
        method: "POST",
        statusCode: 500,
        userEmail: req.authUser?.email || "",
        technicalMessage: err.message,
        userMessage: userMsg,
      });
      return res.status(500).json({ error: userMsg });
    }
  });

  // POST /api/billing/webhooks/razorpay — Server-verified idempotent webhook
  router.post("/webhooks/razorpay", express.raw({ type: "application/json" }), async (req, res, next) => {
    try {
      const sig = req.headers["x-razorpay-signature"];
      const ok = verifyRazorpayWebhookSignature(req.body, sig, process.env.RAZORPAY_WEBHOOK_SECRET);
      if (!ok) return res.status(401).json({ error: "Invalid signature." });

      const event = JSON.parse(req.body.toString("utf8"));
      if (event.event === "payment.captured") {
        const paymentEntity = event.payload?.payment?.entity || {};
        const notes = paymentEntity.notes || {};
        const paymentId = paymentEntity.id;

        if (paymentId && notes.userId && notes.plan) {
          const existing = await Payment.findOne({ providerPaymentId: paymentId });
          if (existing && existing.status === "fulfilled") {
            return res.json({ ok: true, idempotent: true });
          }

          const user = await User.findById(notes.userId);
          if (user) {
            const targetExpiry = computeDeterministicExpiry(user.planExpiresAt, notes.billingCycle || "monthly");
            user.plan = notes.plan;
            user.lastPaidPlan = notes.plan;
            user.billingCycle = notes.billingCycle || "monthly";
            user.billingProvider = "razorpay";
            user.planExpiresAt = targetExpiry;
            await user.save();

            await Payment.findOneAndUpdate(
              { providerPaymentId: paymentId },
              {
                $set: {
                  userEmail: user.email,
                  amount: paymentEntity.amount,
                  currency: paymentEntity.currency || "INR",
                  plan: notes.plan,
                  status: "fulfilled",
                },
              },
              { upsert: true }
            );
          }
        }
      }

      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/billing/webhooks/stripe — Server-verified idempotent webhook
  router.post("/webhooks/stripe", express.raw({ type: "application/json" }), async (req, res, next) => {
    try {
      const sig = req.headers["stripe-signature"];
      const ok = verifyStripeWebhookSignature(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
      if (!ok) return res.status(401).json({ error: "Invalid signature." });

      const event = JSON.parse(req.body.toString("utf8"));
      if (event.type === "checkout.session.completed") {
        const session = event.data?.object || {};
        const meta = session.metadata || {};
        const paymentId = session.payment_intent || session.id;

        if (paymentId && meta.userId && meta.plan) {
          const existing = await Payment.findOne({ providerPaymentId: paymentId });
          if (existing && existing.status === "fulfilled") {
            return res.json({ ok: true, idempotent: true });
          }

          const user = await User.findById(meta.userId);
          if (user) {
            const targetExpiry = computeDeterministicExpiry(user.planExpiresAt, meta.billingCycle || "monthly");
            user.plan = meta.plan;
            user.lastPaidPlan = meta.plan;
            user.billingCycle = meta.billingCycle || "monthly";
            user.billingProvider = "stripe";
            user.stripeCustomerId = session.customer || user.stripeCustomerId;
            user.planExpiresAt = targetExpiry;
            await user.save();

            await Payment.findOneAndUpdate(
              { providerPaymentId: paymentId },
              {
                $set: {
                  userEmail: user.email,
                  amount: session.amount_total,
                  currency: String(session.currency || "usd").toUpperCase(),
                  plan: meta.plan,
                  status: "fulfilled",
                },
              },
              { upsert: true }
            );
          }
        }
      }

      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createBillingRouter;
