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
  fetchLiveRazorpayPayment,
} = require("../lib/billing");

function createBillingRouter({ User, Payment, Subscription, ErrorEvent, createRazorpayOrder, createStripeSession, fetchRazorpayPayment }) {
  const router = express.Router();

  // GET /api/billing/summary — Current plan, usage, catalog, and payment history
  router.get("/summary", requireAuth(User), async (req, res, next) => {
    try {
      const user = req.authUser;
      const plan = normalizePlan(user.plan);
      const limits = getPlanLimits(plan);
      const payments = await Payment.find({
        userEmail: user.email,
        status: { $in: ["paid", "fulfilled", "refunded"] },
      })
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

        // Bind server-authoritative order -> user, plan, cycle, amount in DB
        if (order?.id && typeof Payment?.findOneAndUpdate === "function") {
          await Payment.findOneAndUpdate(
            { razorpayOrderId: order.id },
            {
              $setOnInsert: {
                userId: req.authUser._id,
                userEmail: req.authUser.email,
                provider: "razorpay",
                plan: quote.plan,
                billingCycle: quote.billingCycle,
                amount: quote.amountSmallestUnit,
                currency: quote.currency,
                status: "pending",
                fulfillmentStatus: "pending",
                razorpayOrderId: order.id,
                providerOrderId: order.id,
              },
            },
            { upsert: true }
          );
        }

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

      if (session?.id && typeof Payment?.findOneAndUpdate === "function") {
        await Payment.findOneAndUpdate(
          { providerOrderId: session.id },
          {
            $setOnInsert: {
              userId: req.authUser._id,
              userEmail: req.authUser.email,
              provider: "stripe",
              plan: quote.plan,
              billingCycle: quote.billingCycle,
              amount: quote.amountSmallestUnit,
              currency: quote.currency,
              status: "pending",
              fulfillmentStatus: "pending",
              providerOrderId: session.id,
            },
          },
          { upsert: true }
        );
      }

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

  // POST /api/billing/verify/razorpay — Server-order-locked signature verification + atomic idempotent activation
  router.post("/verify/razorpay", express.json({ limit: "1mb" }), requireAuth(User), async (req, res) => {
    try {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};

      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({ error: "Missing payment verification details." });
      }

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
          technicalMessage: `Razorpay signature verification failed for order ${razorpay_order_id}`,
          userMessage: "We could not verify your payment signature. If money was deducted, please contact support.",
        });
        return res.status(400).json({
          error: "We could not verify your payment. If your account was charged, please contact support for instant activation.",
        });
      }

      // SECURITY: Never trust client-supplied plan/billingCycle — bind strictly to server-saved order record
      const storedOrder = await Payment.findOne({
        razorpayOrderId: razorpay_order_id,
        userEmail: req.authUser.email,
      });

      if (!storedOrder) {
        await recordErrorEvent({
          ErrorEvent,
          source: "billing",
          route: "/api/billing/verify/razorpay",
          method: "POST",
          statusCode: 400,
          userEmail: req.authUser.email,
          technicalMessage: `No server-side order record found for order ${razorpay_order_id} and user ${req.authUser.email}`,
          userMessage: "This payment order does not match your account. Please contact support.",
        });
        return res.status(400).json({
          error: "We could not match this payment order to your account. Please contact support.",
        });
      }

      if (storedOrder.status === "fulfilled" || storedOrder.fulfillmentStatus === "fulfilled") {
        return res.json({
          ok: true,
          idempotent: true,
          plan: storedOrder.plan,
          planExpiresAt: storedOrder.planExpiresAt || req.authUser.planExpiresAt,
        });
      }

      // Re-verify server quote matches stored order amount
      const quote = getServerPrice({
        plan: storedOrder.plan,
        billingCycle: storedOrder.billingCycle,
        currency: storedOrder.currency || "INR",
      });
      if (
        Number(storedOrder.amount) !== Number(quote.amountSmallestUnit) ||
        String(storedOrder.currency || "INR").toUpperCase() !== quote.currency
      ) {
        return res.status(400).json({ error: "Payment amount or currency does not match the selected plan." });
      }

      // Live Razorpay API verification of captured payment amount, currency, and order_id
      const keyId = process.env.RAZORPAY_KEY_ID || "";
      const liveFetcher =
        typeof fetchRazorpayPayment === "function"
          ? fetchRazorpayPayment
          : keyId && keySecret
            ? ({ paymentId }) => fetchLiveRazorpayPayment({ paymentId, keyId, keySecret })
            : null;
      if (liveFetcher) {
        const livePayment = await liveFetcher({ paymentId: razorpay_payment_id });
        const validStatus = ["captured", "authorized"].includes(String(livePayment?.status || "").toLowerCase());
        if (
          !livePayment ||
          livePayment.order_id !== razorpay_order_id ||
          Number(livePayment.amount) !== Number(quote.amountSmallestUnit) ||
          String(livePayment.currency || "").toUpperCase() !== quote.currency ||
          !validStatus
        ) {
          return res.status(400).json({ error: "Captured payment details do not match this order." });
        }
      }

      const user = await User.findById(req.authUser._id);
      if (!user) return res.status(404).json({ error: "Account not found." });

      const targetExpiry = computeDeterministicExpiry(user.planExpiresAt, quote.billingCycle);

      // Atomic idempotent lock on the order record
      const lockedOrder = await Payment.findOneAndUpdate(
        {
          razorpayOrderId: razorpay_order_id,
          userEmail: req.authUser.email,
          fulfillmentStatus: { $ne: "fulfilled" },
        },
        {
          $set: {
            razorpayPaymentId: razorpay_payment_id,
            providerPaymentId: razorpay_payment_id,
            status: "fulfilled",
            fulfillmentStatus: "fulfilled",
            planExpiresAt: targetExpiry,
            fulfilledAt: new Date(),
          },
        },
        { new: true }
      );

      if (!lockedOrder) {
        return res.json({
          ok: true,
          idempotent: true,
          plan: user.plan,
          planExpiresAt: user.planExpiresAt,
        });
      }

      user.plan = quote.plan;
      user.lastPaidPlan = quote.plan;
      user.billingCycle = quote.billingCycle;
      user.billingProvider = "razorpay";
      user.planExpiresAt = targetExpiry;
      user.processingMinutesUsedMonth = 0;
      user.lastUsageResetAt = new Date();
      await user.save();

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
        const orderId = paymentEntity.order_id;

        if (paymentId && notes.userId && notes.plan) {
          const existing = await Payment.findOne({
            $or: [
              { providerPaymentId: paymentId },
              ...(orderId ? [{ razorpayOrderId: orderId }] : []),
            ],
          });
          if (existing && (existing.status === "fulfilled" || existing.fulfillmentStatus === "fulfilled")) {
            return res.json({ ok: true, idempotent: true });
          }

          const planToUse = existing?.plan || notes.plan;
          const cycleToUse = existing?.billingCycle || notes.billingCycle || "monthly";
          const expectedQuote = getServerPrice({ plan: planToUse, billingCycle: cycleToUse, currency: "INR" });
          if (Number(paymentEntity.amount || 0) !== Number(expectedQuote.amountSmallestUnit) || String(paymentEntity.currency || "INR").toUpperCase() !== expectedQuote.currency) {
            return res.status(400).json({ error: "Captured amount below plan price." });
          }

          const user = await User.findById(notes.userId);
          if (user) {
            const targetExpiry = computeDeterministicExpiry(user.planExpiresAt, expectedQuote.billingCycle);
            user.plan = expectedQuote.plan;
            user.lastPaidPlan = expectedQuote.plan;
            user.billingCycle = expectedQuote.billingCycle;
            user.billingProvider = "razorpay";
            user.planExpiresAt = targetExpiry;
            await user.save();

            await Payment.findOneAndUpdate(
              orderId ? { razorpayOrderId: orderId } : { providerPaymentId: paymentId },
              {
                $set: {
                  userId: user._id,
                  userEmail: user.email,
                  provider: "razorpay",
                  amount: paymentEntity.amount,
                  currency: String(paymentEntity.currency || "INR").toUpperCase(),
                  plan: expectedQuote.plan,
                  billingCycle: expectedQuote.billingCycle,
                  razorpayPaymentId: paymentId,
                  providerPaymentId: paymentId,
                  status: "fulfilled",
                  fulfillmentStatus: "fulfilled",
                  planExpiresAt: targetExpiry,
                  fulfilledAt: new Date(),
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

  // POST /api/billing/webhooks/stripe — Server-verified idempotent webhook with paid + amount checks
  router.post("/webhooks/stripe", express.raw({ type: "application/json" }), async (req, res, next) => {
    try {
      const sig = req.headers["stripe-signature"];
      const ok = verifyStripeWebhookSignature(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
      if (!ok) return res.status(401).json({ error: "Invalid signature." });

      const event = JSON.parse(req.body.toString("utf8"));
      if (event.type === "checkout.session.completed") {
        const session = event.data?.object || {};
        if (session.payment_status && session.payment_status !== "paid") {
          return res.json({ ok: true, skipped: "unpaid" });
        }

        const meta = session.metadata || {};
        const paymentId = session.payment_intent || session.id;

        if (paymentId && meta.userId && meta.plan) {
          const existing = await Payment.findOne({ providerPaymentId: paymentId });
          if (existing && (existing.status === "fulfilled" || existing.fulfillmentStatus === "fulfilled")) {
            return res.json({ ok: true, idempotent: true });
          }

          const currency = String(session.currency || "usd").toUpperCase();
          const expectedQuote = getServerPrice({
            plan: meta.plan,
            billingCycle: meta.billingCycle || "monthly",
            currency: currency === "INR" ? "INR" : "USD",
          });
          if (
            session.amount_total !== undefined &&
            Number(session.amount_total) !== Number(expectedQuote.amountSmallestUnit) || currency !== expectedQuote.currency
          ) {
            return res.status(400).json({ error: "Paid amount below plan price." });
          }

          const user = await User.findById(meta.userId);
          if (user) {
            const targetExpiry = computeDeterministicExpiry(user.planExpiresAt, expectedQuote.billingCycle);
            user.plan = expectedQuote.plan;
            user.lastPaidPlan = expectedQuote.plan;
            user.billingCycle = expectedQuote.billingCycle;
            user.billingProvider = "stripe";
            user.stripeCustomerId = session.customer || user.stripeCustomerId;
            user.planExpiresAt = targetExpiry;
            await user.save();

            await Payment.findOneAndUpdate(
              { providerPaymentId: paymentId },
              {
                $set: {
                  userId: user._id,
                  userEmail: user.email,
                  provider: "stripe",
                  amount: session.amount_total ?? expectedQuote.amountSmallestUnit,
                  currency,
                  plan: expectedQuote.plan,
                  billingCycle: expectedQuote.billingCycle,
                  providerOrderId: session.id,
                  providerPaymentId: paymentId,
                  status: "fulfilled",
                  fulfillmentStatus: "fulfilled",
                  planExpiresAt: targetExpiry,
                  fulfilledAt: new Date(),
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
