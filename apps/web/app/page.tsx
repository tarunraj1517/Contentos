"use client";
import { useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";
import { ShowcaseReels } from "../components/ShowcaseReels";

const PLANS = [
  {
    id: "creator",
    name: "Creator",
    inrMo: 299,
    inrYr: 2870,
    usdMo: 12,
    usdYr: 115,
    minutes: "120 min / mo",
    jobs: "2 concurrent jobs",
    seats: "1 seat",
  },
  {
    id: "pro",
    name: "Pro",
    popular: true,
    inrMo: 799,
    inrYr: 7670,
    usdMo: 29,
    usdYr: 278,
    minutes: "450 min / mo",
    jobs: "4 concurrent jobs",
    seats: "3 team seats",
  },
  {
    id: "agency",
    name: "Agency",
    inrMo: 2499,
    inrYr: 23990,
    usdMo: 79,
    usdYr: 758,
    minutes: "1,500 min / mo",
    jobs: "8 concurrent jobs",
    seats: "15 team seats",
  },
];

const PIPELINE_STEPS = [
  "ingest -> probing 1080p stream",
  "whisper -> word timestamps ready",
  "cuts -> removing 14 dead pauses",
  "render -> 10 reels ready (9:16)",
];

const WAVE_BARS = [42, 78, 92, 12, 10, 70, 86, 58, 14, 12, 95, 74, 62, 15, 88, 72, 48, 10, 84, 66];

export default function HomePage() {
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [autoCut, setAutoCut] = useState(true);
  const [simStep, setSimStep] = useState(4);
  const [running, setRunning] = useState(false);

  function runDemo() {
    if (running) return;
    setRunning(true);
    setSimStep(0);
    PIPELINE_STEPS.forEach((_, i) => {
      setTimeout(() => {
        setSimStep(i + 1);
        if (i === PIPELINE_STEPS.length - 1) setRunning(false);
      }, (i + 1) * 380);
    });
  }

  function formatPrice(p: (typeof PLANS)[number]) {
    if (currency === "INR") {
      const n = cycle === "yearly" ? p.inrYr : p.inrMo;
      return `₹${n.toLocaleString("en-IN")}`;
    }
    const n = cycle === "yearly" ? p.usdYr : p.usdMo;
    return `$${n}`;
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bg) 86%, transparent)",
          borderColor: "var(--border)",
        }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 font-semibold text-sm tracking-tight">
            <span className="w-6 h-6 rounded cos-btn-primary cos-mono text-[11px] font-bold flex items-center justify-center">
              C/
            </span>
            <span>ContentOS</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium cos-muted">
            <a href="#showcase" className="hover:opacity-100 transition-opacity">
              Clips
            </a>
            <a href="#engine" className="hover:opacity-100 transition-opacity">
              Engine
            </a>
            <a href="#pricing" className="hover:opacity-100 transition-opacity">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle variant="public" />
            <Link
              href="/login"
              className="hidden sm:inline-flex px-2.5 py-1.5 text-xs font-medium cos-muted hover:opacity-80"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="px-3.5 py-1.5 rounded-md cos-btn-primary text-xs font-semibold transition-opacity"
            >
              Start
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-20 space-y-20 flex-1">
        {/* Hero Split Bento */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 cos-panel rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl font-extrabold cos-tight leading-[1.05]">
                1 video.
                <br />
                10 viral reels.
              </h1>
              <p className="text-sm sm:text-base cos-muted max-w-md">
                Paste a YouTube link or upload an MP4. ContentOS cuts hooks, removes silences, and burns captions in minutes.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/signup"
                className="px-5 py-2.5 rounded-lg cos-btn-primary text-xs sm:text-sm font-semibold"
              >
                Start Creating →
              </Link>
              <a
                href="#showcase"
                className="px-4 py-2.5 rounded-lg cos-panel-2 text-xs sm:text-sm font-medium hover:opacity-85"
              >
                Watch clips
              </a>
            </div>
          </div>

          {/* Interactive Pipeline Simulator */}
          <div className="lg:col-span-5 cos-panel rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: "var(--border)" }}>
              <span className="cos-mono text-xs font-semibold">pipeline.run</span>
              <span className="inline-flex items-center gap-1.5 cos-mono text-[10px] text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {running ? "RUNNING" : "READY"}
              </span>
            </div>

            <div className="space-y-2 cos-mono text-xs">
              {PIPELINE_STEPS.map((line, idx) => {
                const done = simStep > idx;
                return (
                  <div
                    key={line}
                    className="px-3 py-2 rounded-lg cos-panel-2 flex items-center justify-between gap-2"
                  >
                    <span className={done ? "" : "cos-muted"}>{line}</span>
                    <span className={done ? "text-emerald-400 font-semibold" : "cos-muted"}>
                      {done ? "OK" : ".."}
                    </span>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={runDemo}
              disabled={running}
              className="w-full py-2.5 rounded-lg cos-btn-primary cos-mono text-xs font-semibold disabled:opacity-60"
            >
              {running ? "Processing..." : "Run ↵"}
            </button>
          </div>
        </section>

        {/* Real 4-Reel Zero-Lag Showcase */}
        <ShowcaseReels />

        {/* Engine Section */}
        <section id="engine" className="space-y-5">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold cos-tight">Built to ship fast.</h2>
            <p className="text-sm cos-muted mt-1">Tight pacing, crisp captions, zero bloat.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 cos-panel rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold">Auto-Cut Silences</h3>
                  <p className="text-xs cos-muted">Strips awkward pauses before rendering.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setAutoCut((v) => !v)}
                  className={`px-3 py-1 rounded cos-mono text-xs font-semibold border ${
                    autoCut
                      ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                      : "cos-panel-2 cos-muted"
                  }`}
                >
                  {autoCut ? "ON" : "OFF"}
                </button>
              </div>

              <div className="h-20 cos-panel-2 rounded-lg px-3 flex items-center justify-between gap-1">
                {WAVE_BARS.map((h, i) => {
                  const isSilence = h < 18;
                  return (
                    <div
                      key={i}
                      className={`flex-1 rounded-sm transition-all ${
                        isSilence && autoCut ? "bg-red-500/50" : "bg-emerald-500/80"
                      }`}
                      style={{ height: `${h}%` }}
                    />
                  );
                })}
              </div>

              <div className="flex items-center justify-between cos-mono text-[11px] cos-muted">
                <span>{autoCut ? "Dead air removed: -2.4s" : "Original audio kept"}</span>
                <span>FFmpeg · 1080p</span>
              </div>
            </div>

            <div className="lg:col-span-5 cos-panel rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold">Everything in one workspace</h3>
                <ul className="space-y-2 text-xs cos-muted">
                  <li className="flex items-center justify-between cos-panel-2 px-3 py-2 rounded-lg">
                    <span>Word-level Hinglish &amp; EN captions</span>
                    <span className="cos-mono text-emerald-400">4 styles</span>
                  </li>
                  <li className="flex items-center justify-between cos-panel-2 px-3 py-2 rounded-lg">
                    <span>Browser Trim, Format &amp; Audio editor</span>
                    <span className="cos-mono text-emerald-400">9:16</span>
                  </li>
                  <li className="flex items-center justify-between cos-panel-2 px-3 py-2 rounded-lg">
                    <span>Auto-cleanup storage</span>
                    <span className="cos-mono text-emerald-400">24h / 72h</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/dashboard/ai-studio"
                className="w-full py-2 rounded-lg cos-panel-2 text-center text-xs font-semibold hover:opacity-85"
              >
                Open AI Studio →
              </Link>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold cos-tight">Simple pricing.</h2>
              <p className="text-sm cos-muted mt-1">Pay for processing minutes. Cancel anytime.</p>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center p-0.5 rounded-md cos-panel-2 cos-mono text-[11px]">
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
              <div className="flex items-center p-0.5 rounded-md cos-panel-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setCycle("monthly")}
                  className={`px-2.5 py-1 rounded font-semibold ${cycle === "monthly" ? "cos-btn-primary" : "cos-muted"}`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setCycle("yearly")}
                  className={`px-2.5 py-1 rounded font-semibold ${cycle === "yearly" ? "cos-btn-primary" : "cos-muted"}`}
                >
                  Yearly
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PLANS.map((p) => (
              <div
                key={p.id}
                className="cos-panel rounded-xl p-6 flex flex-col justify-between gap-6"
                style={p.popular ? { borderColor: "#10B981" } : undefined}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold">{p.name}</span>
                    {p.popular && (
                      <span className="cos-mono text-[10px] text-emerald-400">POPULAR</span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold cos-mono cos-tight">
                      {formatPrice(p)}
                    </span>
                    <span className="cos-mono text-xs cos-muted">
                      /{cycle === "yearly" ? "yr" : "mo"}
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-xs cos-muted pt-1">
                    <li>{p.minutes}</li>
                    <li>{p.jobs}</li>
                    <li>{p.seats}</li>
                  </ul>
                </div>

                <Link
                  href={`/signup?plan=${p.id}`}
                  className={`w-full py-2.5 rounded-lg text-center text-xs font-semibold ${
                    p.popular ? "cos-btn-primary" : "cos-panel-2 hover:opacity-85"
                  }`}
                >
                  Get {p.name}
                </Link>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t py-6" style={{ borderColor: "var(--border)" }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs cos-muted">
          <span className="cos-mono">ContentOS © 2027</span>
          <div className="flex items-center gap-5">
            <Link href="/privacy" className="hover:underline">
              Privacy
            </Link>
            <Link href="/terms" className="hover:underline">
              Terms
            </Link>
            <Link href="/contact" className="hover:underline">
              Contact
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
