"use client";
import { useEffect, useState } from "react";
import { api } from "../../../lib/api";

const PAID_PLANS = [
  {
    id: "creator",
    name: "Creator",
    tagline: "Solo creators publishing daily reels",
    features: [
      "120 min / month",
      "1080p clean export (zero watermark)",
      "2 concurrent jobs · 1 seat",
      "English, Hindi & Hinglish captions",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "Active channels & production teams",
    popular: true,
    features: [
      "450 min / month",
      "1080p clean export (zero watermark)",
      "4 concurrent jobs · 3 team seats",
      "All Creator features included",
    ],
  },
  {
    id: "agency",
    name: "Agency",
    tagline: "Multi-channel agencies & studios",
    features: [
      "1,500 min / month",
      "1080p priority queue (zero watermark)",
      "8 concurrent jobs · 15 team seats",
      "Multi-brand workflows",
    ],
  },
];

function formatPrice(amountSmallest: number | undefined, currency: "INR" | "USD") {
  if (!amountSmallest) return currency === "INR" ? "₹0" : "$0";
  const major = amountSmallest / 100;
  return currency === "INR"
    ? `₹${major.toLocaleString("en-IN")}`
    : `$${major.toLocaleString("en-US")}`;
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if ((window as any).Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function BillingPage() {
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [busyPlan, setBusyPlan] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api.billing
      .summary()
      .then((res) => {
        setSummary(res);
        if (res?.currencyPreference === "USD") setCurrency("USD");
      })
      .catch((err) => setError(err.message || "Unable to load subscription details."))
      .finally(() => setLoading(false));
  }, []);

  async function refreshSummary() {
    const fresh = await api.billing.summary();
    setSummary(fresh);
  }

  async function handleCheckout(planId: string) {
    setBusyPlan(planId);
    setError("");
    setNotice("");
    try {
      const res = await api.billing.checkout({ plan: planId, billingCycle: cycle, currency });
      if (res.provider === "stripe" && res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }
      if (res.configured && res.provider === "razorpay" && res.keyId && res.order?.id) {
        const loaded = await loadRazorpayScript();
        if (!loaded || !(window as any).Razorpay) {
          throw new Error("Could not load the payment popup. Please check your connection.");
        }
        const planMeta = PAID_PLANS.find((p) => p.id === planId);
        const rzp = new (window as any).Razorpay({
          key: res.keyId,
          amount: res.order.amount,
          currency: res.order.currency || "INR",
          name: "ContentOS",
          description: `${planMeta?.name || planId} Plan (${cycle === "yearly" ? "Yearly" : "Monthly"})`,
          order_id: res.order.id,
          prefill: {
            name: res.prefill?.name || "",
            email: res.prefill?.email || "",
          },
          theme: { color: "#09090B" },
          handler: async (paymentRes: any) => {
            try {
              await api.billing.verifyRazorpay({
                razorpay_order_id: paymentRes.razorpay_order_id,
                razorpay_payment_id: paymentRes.razorpay_payment_id,
                razorpay_signature: paymentRes.razorpay_signature,
                plan: planId,
                billingCycle: cycle,
              });
              await refreshSummary();
              setNotice(`Payment successful. Your ${planMeta?.name || planId} plan is now active.`);
            } catch (verifyErr: any) {
              setError(verifyErr.message || "Payment received, activation pending. Please refresh.");
            }
          },
        });
        rzp.on("payment.failed", () => {
          setError("Payment was not completed. No charges were applied.");
        });
        rzp.open();
      } else {
        setNotice("Online checkout is being finalized for this region. Contact support for activation.");
      }
    } catch (err: any) {
      setError(err.message || "Unable to start checkout right now.");
    } finally {
      setBusyPlan("");
    }
  }

  const activePlan = summary?.plan || "free";
  const hasPaidPlan = activePlan !== "free";
  const usedMin = summary?.usage?.processingMinutesUsedMonth || 0;
  const limitMin = summary?.limits?.monthlyProcessingMin || 0;
  const pctMin = limitMin > 0 ? Math.min(100, Math.round((usedMin / limitMin) * 100)) : 0;

  return (
    <main className="p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold cos-tight">Billing.</h1>
          <p className="text-sm cos-muted mt-1">Manage your plan, minutes, and invoices.</p>
        </div>

        <div className="flex items-center gap-2">
          <div role="group" aria-label="Currency selector" className="inline-flex rounded-md cos-panel-2 p-0.5 cos-mono text-xs">
            <button
              type="button"
              onClick={() => setCurrency("INR")}
              className={`px-2.5 py-1 rounded font-semibold ${currency === "INR" ? "cos-btn-primary" : "cos-muted"}`}
            >
              ₹
            </button>
            <button
              type="button"
              onClick={() => setCurrency("USD")}
              className={`px-2.5 py-1 rounded font-semibold ${currency === "USD" ? "cos-btn-primary" : "cos-muted"}`}
            >
              $
            </button>
          </div>

          <div className="inline-flex rounded-md cos-panel-2 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setCycle("monthly")}
              className={`px-3 py-1 rounded font-semibold ${cycle === "monthly" ? "cos-btn-primary" : "cos-muted"}`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setCycle("yearly")}
              className={`px-3 py-1 rounded font-semibold ${cycle === "yearly" ? "cos-btn-primary" : "cos-muted"}`}
            >
              Yearly (-20%)
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400">{error}</div>
      )}
      {notice && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400">{notice}</div>
      )}

      {loading ? (
        <div className="p-6 rounded-xl cos-panel text-xs cos-mono cos-muted">Loading subscription...</div>
      ) : (
        <>
          <section className="p-5 rounded-xl cos-panel grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <p className="text-base font-bold capitalize">
                  {hasPaidPlan ? `${activePlan} Plan` : "No Active Plan"}
                </p>
                {hasPaidPlan && (
                  <span className="cos-mono text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="text-xs cos-muted">
                {hasPaidPlan
                  ? "1080p clean exports · zero watermark"
                  : "Pick a plan below to unlock AI Studio and Editor."}
              </p>
            </div>

            <div className="md:col-span-2 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="cos-muted">Monthly processing</span>
                <span className="cos-mono font-semibold">
                  {usedMin} / {limitMin} min ({pctMin}%)
                </span>
              </div>
              <div className="h-1.5 rounded-full cos-panel-2 overflow-hidden">
                <div className="h-full bg-emerald-500 transition-all" style={{ width: `${pctMin}%` }} />
              </div>
              <p className="text-[11px] cos-muted">
                Clips auto-delete 24h after download (72h idle).
              </p>
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PAID_PLANS.map((p) => {
              const isCurrent = activePlan === p.id;
              const amount = summary?.catalog?.[p.id]?.[cycle]?.[currency];
              return (
                <div
                  key={p.id}
                  className="p-5 rounded-xl cos-panel flex flex-col justify-between gap-6"
                  style={isCurrent || p.popular ? { borderColor: "#10B981" } : undefined}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold">{p.name}</h2>
                      {isCurrent ? (
                        <span className="cos-mono text-[10px] text-emerald-400">CURRENT</span>
                      ) : p.popular ? (
                        <span className="cos-mono text-[10px] text-emerald-400">POPULAR</span>
                      ) : null}
                    </div>
                    <p className="text-xs cos-muted">{p.tagline}</p>

                    <div className="pt-1 pb-3 border-b" style={{ borderColor: "var(--border)" }}>
                      <span className="text-2xl sm:text-3xl font-bold cos-mono cos-tight">
                        {formatPrice(amount, currency)}
                      </span>
                      <span className="text-xs cos-mono cos-muted">/{cycle === "yearly" ? "yr" : "mo"}</span>
                    </div>

                    <ul className="space-y-1.5 text-xs cos-muted">
                      {p.features.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={isCurrent || busyPlan === p.id}
                    onClick={() => handleCheckout(p.id)}
                    className={`w-full py-2.5 rounded-lg text-xs font-semibold transition-opacity ${
                      isCurrent ? "cos-panel-2 cos-muted cursor-default" : "cos-btn-primary"
                    }`}
                  >
                    {isCurrent
                      ? "Active Plan"
                      : busyPlan === p.id
                      ? "Starting Checkout..."
                      : `Get ${p.name}`}
                  </button>
                </div>
              );
            })}
          </section>

          <section className="rounded-xl cos-panel overflow-hidden">
            <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: "var(--border)" }}>
              <h2 className="text-xs font-semibold">Invoices</h2>
              <span className="cos-mono text-[11px] cos-muted">Razorpay / Stripe</span>
            </div>
            {!summary?.payments?.length ? (
              <p className="p-4 text-xs cos-muted">No invoices recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b cos-muted cos-mono text-[11px]" style={{ borderColor: "var(--border)" }}>
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">Plan</th>
                      <th className="py-2.5 px-4">Amount</th>
                      <th className="py-2.5 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: "var(--border)" }}>
                    {summary.payments.map((pay: any) => (
                      <tr key={pay._id}>
                        <td className="py-2.5 px-4 cos-muted">
                          {pay.createdAt ? new Date(pay.createdAt).toLocaleDateString() : "—"}
                        </td>
                        <td className="py-2.5 px-4 capitalize font-medium">{pay.plan}</td>
                        <td className="py-2.5 px-4 cos-mono font-semibold">
                          {formatPrice(pay.amount, pay.currency === "USD" ? "USD" : "INR")}
                        </td>
                        <td className="py-2.5 px-4 text-emerald-400 uppercase cos-mono text-[11px]">{pay.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
