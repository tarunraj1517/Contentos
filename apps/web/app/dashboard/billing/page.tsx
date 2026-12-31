"use client";
import { useEffect, useState } from "react";
import { api } from "../../../lib/api";

const PAID_PLANS = [
  {
    id: "creator",
    name: "Creator",
    tagline: "Solo creators publishing daily shorts",
    popular: true,
    features: [
      "120 processing minutes / month (2 hrs video)",
      "1080p clean export (zero watermark)",
      "20 GB storage · 2 concurrent jobs",
      "English, Hindi & Hinglish Auto Captions",
      "Brand Kit & Post Planner",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "Active channels & production teams",
    features: [
      "450 processing minutes / month (7.5 hrs video)",
      "1080p clean export (zero watermark)",
      "100 GB storage · 4 concurrent jobs",
      "3 Team Members seats",
      "All Creator features included",
    ],
  },
  {
    id: "agency",
    name: "Agency",
    tagline: "Multi-channel agencies & studios",
    features: [
      "1,500 processing minutes / month (25 hrs video)",
      "1080p priority queue (zero watermark)",
      "500 GB storage · 8 concurrent jobs",
      "15 Team Members seats",
      "Dedicated multi-brand workflows",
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
      .catch((err) => setError(err.message || "Unable to load your subscription details right now."))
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
          throw new Error("Could not load the payment popup. Please check your internet connection and try again.");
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
          theme: { color: "#1D4ED8" },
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
              setNotice(`Payment successful! Your ${planMeta?.name || planId} plan is now active.`);
            } catch (verifyErr: any) {
              setError(verifyErr.message || "Payment received, but activation is pending. Please refresh or contact support.");
            }
          },
        });
        rzp.on("payment.failed", () => {
          setError("Payment was not completed. No charges were applied — please try again.");
        });
        rzp.open();
      } else {
        setNotice(
          "Online checkout is currently being finalized for this region. Please try again shortly or reach out via Contact Support for instant activation."
        );
      }
    } catch (err: any) {
      setError(err.message || "Unable to start checkout right now. Please try again in a moment.");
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
    <main className="p-6 md:p-8 max-w-6xl w-full space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">Plans & Billing</h1>
          <p className="text-sm text-[#8F98AD] mt-1">
            Every plan includes 1080p watermark-free exports and English, Hindi, and Hinglish Auto Captions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Currency selector"
            className="inline-flex rounded-full bg-[#141821] border border-[#232938] p-1 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => setCurrency("INR")}
              aria-label="Switch currency to INR"
              className={`w-9 h-7 rounded-full flex items-center justify-center transition-colors ${
                currency === "INR" ? "bg-[#1D4ED8] text-white cos-keep-white" : "text-[#8F98AD] hover:text-white"
              }`}
            >
              ₹
            </button>
            <button
              type="button"
              onClick={() => setCurrency("USD")}
              aria-label="Switch currency to USD"
              className={`w-9 h-7 rounded-full flex items-center justify-center transition-colors ${
                currency === "USD" ? "bg-[#1D4ED8] text-white cos-keep-white" : "text-[#8F98AD] hover:text-white"
              }`}
            >
              $
            </button>
          </div>

          <div className="inline-flex rounded-full bg-[#141821] border border-[#232938] p-1 text-xs">
            <button
              type="button"
              onClick={() => setCycle("monthly")}
              className={`px-3 py-1 rounded-full transition-colors ${
                cycle === "monthly" ? "bg-[#232938] text-white" : "text-[#8F98AD]"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setCycle("yearly")}
              className={`px-3 py-1 rounded-full transition-colors ${
                cycle === "yearly" ? "bg-[#232938] text-white" : "text-[#8F98AD]"
              }`}
            >
              Yearly (-20%)
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">{error}</div>
      )}
      {notice && (
        <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/30 text-sm text-blue-200">{notice}</div>
      )}

      {loading ? (
        <div className="p-6 rounded-xl bg-[#141821] border border-[#232938] text-sm text-[#8F98AD]">
          Loading subscription details...
        </div>
      ) : (
        <>
          <section className="p-5 rounded-xl bg-[#141821] border border-[#232938] grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#8F98AD]">Current Status</p>
              <p className="text-2xl font-semibold text-white mt-1 capitalize">
                {hasPaidPlan ? activePlan : "No Active Plan"}
              </p>
              <p className="text-xs text-[#8F98AD] mt-1">
                {hasPaidPlan
                  ? "Zero watermark · 1080p clean exports active"
                  : "Choose a plan below to unlock AI Clip Generator and Video Editor."}
              </p>
            </div>

            <div className="md:col-span-2 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="uppercase tracking-wider text-[#8F98AD]">Monthly Video Processing</span>
                <span className="font-mono text-white">
                  {usedMin} / {limitMin} min ({pctMin}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#0D0F14] border border-[#232938] overflow-hidden">
                <div className="h-full bg-[#1D4ED8]" style={{ width: `${pctMin}%` }} />
              </div>
              <p className="text-xs text-[#8F98AD]">
                Generated clips auto-delete 24 hours after download (or 72 hours if unused) to keep workspace storage fast.
              </p>
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {PAID_PLANS.map((p) => {
              const isCurrent = activePlan === p.id;
              const amount = summary?.catalog?.[p.id]?.[cycle]?.[currency];
              return (
                <div
                  key={p.id}
                  className={`p-6 rounded-xl border flex flex-col justify-between ${
                    isCurrent || p.popular ? "bg-[#141821] border-[#1D4ED8]" : "bg-[#141821] border-[#232938]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-semibold text-white">{p.name}</h2>
                      {isCurrent ? (
                        <span className="px-2 py-0.5 rounded bg-[#1D4ED8]/20 text-[#93C5FD] text-[10px] font-mono uppercase">
                          Current
                        </span>
                      ) : p.popular ? (
                        <span className="px-2 py-0.5 rounded bg-[#1D4ED8]/20 text-[#93C5FD] text-[10px] font-mono uppercase">
                          Most Popular
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-[#8F98AD] mt-1">{p.tagline}</p>

                    <div className="mt-4 pb-4 border-b border-[#232938]">
                      <span className="text-3xl font-semibold text-white font-mono">
                        {formatPrice(amount, currency)}
                      </span>
                      <span className="text-xs text-[#8F98AD]">/{cycle === "yearly" ? "year" : "month"}</span>
                    </div>

                    <ul className="mt-4 space-y-2 text-xs text-[#C5CCD9]">
                      {p.features.map((f) => (
                        <li key={f}>• {f}</li>
                      ))}
                    </ul>
                  </div>

                  <button
                    disabled={isCurrent || busyPlan === p.id}
                    onClick={() => handleCheckout(p.id)}
                    className={`mt-6 w-full py-2.5 rounded-md text-xs font-medium transition-colors ${
                      isCurrent
                        ? "bg-[#0D0F14] border border-[#232938] text-[#8F98AD] cursor-default"
                        : "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white cos-keep-white"
                    }`}
                  >
                    {isCurrent
                      ? "Active Plan"
                      : busyPlan === p.id
                      ? "Starting Checkout..."
                      : `Start ${p.name} Plan`}
                  </button>
                </div>
              );
            })}
          </section>

          <section className="p-5 rounded-xl bg-[#141821] border border-[#232938] space-y-3">
            <h2 className="text-sm font-medium text-white uppercase tracking-wider">Billing History</h2>
            {!summary?.payments?.length ? (
              <p className="text-sm text-[#8F98AD]">No invoices or payments recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#232938] text-[#8F98AD] uppercase">
                      <th className="py-2 pr-4">Date</th>
                      <th className="py-2 pr-4">Plan</th>
                      <th className="py-2 pr-4">Amount</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#232938]">
                    {summary.payments.map((pay: any) => (
                      <tr key={pay._id}>
                        <td className="py-2.5 pr-4 text-[#C5CCD9]">
                          {pay.createdAt ? new Date(pay.createdAt).toLocaleDateString() : "—"}
                        </td>
                        <td className="py-2.5 pr-4 text-white capitalize">{pay.plan}</td>
                        <td className="py-2.5 pr-4 font-mono text-white">
                          {formatPrice(pay.amount, pay.currency === "USD" ? "USD" : "INR")}
                        </td>
                        <td className="py-2.5 text-emerald-400 uppercase font-mono">{pay.status}</td>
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
