"use client";
import { useEffect, useState } from "react";
import { api } from "../../../lib/api";

const PLANS = [
  {
    id: "free",
    name: "Free",
    tagline: "Explore the AI clipping workflow",
    features: [
      "30 processing minutes / month",
      "720p export with subtle ContentOS mark",
      "2 GB workspace storage",
      "1 concurrent render job",
    ],
  },
  {
    id: "creator",
    name: "Creator",
    tagline: "Solo creators publishing daily shorts",
    features: [
      "180 processing minutes / month",
      "1080p clean export (zero watermark)",
      "20 GB storage · 2 concurrent jobs",
      "Brand Studio & Content Calendar",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "Active channels & production teams",
    features: [
      "600 processing minutes / month",
      "1080p clean export (zero watermark)",
      "100 GB storage · 4 concurrent jobs",
      "3 Team Workspace seats",
    ],
  },
  {
    id: "agency",
    name: "Agency",
    tagline: "Multi-channel agencies & studios",
    features: [
      "2,000 processing minutes / month",
      "1080p priority queue (zero watermark)",
      "500 GB storage · 8 concurrent jobs",
      "15 Team Workspace seats",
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

  async function handleCheckout(planId: string) {
    if (planId === "free") return;
    setBusyPlan(planId);
    setError("");
    setNotice("");
    try {
      const res = await api.billing.checkout({ plan: planId, billingCycle: cycle, currency });
      if (res.provider === "stripe" && res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }
      if (res.configured && res.provider === "razorpay" && res.keyId) {
        setNotice(
          `Your checkout session (${formatPrice(res.quote?.amountSmallestUnit, "INR")}) is ready. Complete payment to activate your plan immediately.`
        );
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

  const usedMin = summary?.usage?.processingMinutesUsedMonth || 0;
  const limitMin = summary?.limits?.monthlyProcessingMin || 30;
  const pctMin = Math.min(100, Math.round((usedMin / limitMin) * 100));

  return (
    <main className="p-6 md:p-8 max-w-6xl w-full space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">Subscription & Usage</h1>
          <p className="text-sm text-[#8F98AD] mt-1">
            Manage your monthly processing quota and upgrade whenever your channel grows.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Sleek Symbol-Only Currency Toggle */}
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
          {/* Current Usage Summary */}
          <section className="p-5 rounded-xl bg-[#141821] border border-[#232938] grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#8F98AD]">Active Plan</p>
              <p className="text-2xl font-semibold text-white mt-1 capitalize">{summary?.plan || "free"}</p>
              <p className="text-xs text-[#8F98AD] mt-1">
                {summary?.limits?.watermark ? "Includes subtle ContentOS mark" : "Zero watermark · 1080p clean exports"}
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
                Max upload: {summary?.limits?.maxUploadMb || 250} MB · Concurrent jobs:{" "}
                {summary?.limits?.concurrentJobs || 1} · Storage: {summary?.limits?.storageGb || 2} GB
              </p>
            </div>
          </section>

          {/* Plan Cards */}
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {PLANS.map((p) => {
              const isCurrent = (summary?.plan || "free") === p.id;
              const amount = summary?.catalog?.[p.id]?.[cycle]?.[currency];
              return (
                <div
                  key={p.id}
                  className={`p-5 rounded-xl border flex flex-col justify-between ${
                    isCurrent ? "bg-[#141821] border-[#1D4ED8]" : "bg-[#141821] border-[#232938]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-semibold text-white">{p.name}</h2>
                      {isCurrent && (
                        <span className="px-2 py-0.5 rounded bg-[#1D4ED8]/20 text-[#93C5FD] text-[10px] font-mono uppercase">
                          Current
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#8F98AD] mt-1">{p.tagline}</p>

                    <div className="mt-4 pb-4 border-b border-[#232938]">
                      <span className="text-3xl font-semibold text-white font-mono">
                        {p.id === "free" ? (currency === "INR" ? "₹0" : "$0") : formatPrice(amount, currency)}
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
                    disabled={isCurrent || p.id === "free" || busyPlan === p.id}
                    onClick={() => handleCheckout(p.id)}
                    className={`mt-6 w-full py-2 rounded-md text-xs font-medium transition-colors ${
                      isCurrent || p.id === "free"
                        ? "bg-[#0D0F14] border border-[#232938] text-[#8F98AD] cursor-default"
                        : "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white cos-keep-white"
                    }`}
                  >
                    {isCurrent
                      ? "Active Plan"
                      : p.id === "free"
                      ? "Included"
                      : busyPlan === p.id
                      ? "Starting Checkout..."
                      : `Upgrade to ${p.name}`}
                  </button>
                </div>
              );
            })}
          </section>

          {/* Payment History */}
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
