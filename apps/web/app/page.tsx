"use client";
import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ThemeToggle } from "../components/ThemeToggle";
import { ShowcaseReels } from "../components/ShowcaseReels";
import { SiteFooter } from "../components/SiteFooter";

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

const WAVE_BARS = [42, 78, 92, 12, 10, 70, 86, 58, 14, 12, 95, 74, 62, 15, 88, 72, 48, 10, 84, 66, 90, 52];

export default function HomePage() {
  const router = useRouter();
  const [videoUrl, setVideoUrl] = useState("");
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [autoCut, setAutoCut] = useState(true);

  function handleQuickStart(e: FormEvent) {
    e.preventDefault();
    const trimmed = videoUrl.trim();
    if (trimmed) {
      router.push(`/signup?url=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/signup");
    }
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
      {/* Minimal Sticky Header */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bg) 88%, transparent)",
          borderColor: "var(--border)",
        }}
      >
        <div className="max-w-5xl mx-auto px-5 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 font-semibold text-sm tracking-tight">
            <img src="/favicon.svg" alt="Splicen" className="w-6 h-6 rounded" />
            <span>Splicen</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium cos-muted">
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

          <div className="flex items-center gap-2.5">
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

      <main className="flex-1 max-w-5xl w-full mx-auto px-5 sm:px-6">
        {/* Open, Borderless Editorial Hero */}
        <section className="pt-14 sm:pt-20 pb-14 sm:pb-16">
          <div className="max-w-2xl space-y-6">
            <h1 className="text-[2.65rem] sm:text-6xl font-extrabold cos-tight leading-[1.03] tracking-tight">
              1 video.
              <br />
              10 viral reels.
            </h1>

            <p className="text-base sm:text-lg cos-muted leading-relaxed max-w-xl">
              Drop a YouTube link or MP4. Splicen finds the strongest hooks, cuts dead silences,
              and burns crisp Hinglish &amp; English captions in minutes.
            </p>

            {/* Clean Single-Line Action Input (No Box-in-Box Clutter) */}
            <form
              onSubmit={handleQuickStart}
              className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 max-w-xl"
            >
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="Paste a YouTube link..."
                aria-label="YouTube video link"
                className="flex-1 h-11 px-3.5 rounded-lg border text-sm bg-transparent focus:outline-none"
                style={{
                  borderColor: "var(--border-strong, var(--border))",
                  backgroundColor: "color-mix(in srgb, var(--surface) 60%, transparent)",
                }}
              />
              <button
                type="submit"
                className="h-11 px-5 rounded-lg cos-btn-primary text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Get clips →
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs cos-muted pt-1">
              <span>Zero watermarks</span>
              <span>·</span>
              <span>1080p 9:16 exports</span>
              <span>·</span>
              <a href="#showcase" className="underline underline-offset-4 hover:opacity-100">
                Watch real outputs ↓
              </a>
            </div>
          </div>
        </section>

        {/* Real Playable 9:16 Clips Showcase — Immediately Below Hero */}
        <div className="border-t pt-12 sm:pt-14 pb-16" style={{ borderColor: "var(--border)" }}>
          <ShowcaseReels />
        </div>

        {/* Hairline-Divided Engine Section (Zero Nested Boxes) */}
        <section
          id="engine"
          className="border-t py-14 sm:py-16 space-y-10"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="max-w-lg space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold cos-tight">Built to ship fast.</h2>
            <p className="text-sm sm:text-base cos-muted">
              Tight pacing, frame-accurate captions, and zero timeline clutter.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left: Open Interactive Waveform (No Card Box) */}
            <div className="lg:col-span-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold">Auto-Cut Silences</h3>
                  <p className="text-xs cos-muted mt-0.5">
                    Removes pauses over 0.48s and re-syncs word timestamps automatically.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAutoCut((v) => !v)}
                  className={`px-3 py-1 rounded-md cos-mono text-xs font-semibold border cursor-pointer transition-colors ${
                    autoCut
                      ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/40"
                      : "cos-muted"
                  }`}
                  style={!autoCut ? { borderColor: "var(--border)" } : undefined}
                >
                  {autoCut ? "ON" : "OFF"}
                </button>
              </div>

              <div
                className="h-24 pt-3 pb-2 border-y flex items-end justify-between gap-1.5"
                style={{ borderColor: "var(--border)" }}
              >
                {WAVE_BARS.map((h, i) => {
                  const isSilence = h < 18;
                  return (
                    <div
                      key={i}
                      className={`flex-1 rounded-xs transition-all duration-200 ${
                        isSilence && autoCut
                          ? "bg-red-500/45"
                          : isSilence
                            ? "bg-zinc-500/40"
                            : "bg-emerald-500/85"
                      }`}
                      style={{ height: `${h}%` }}
                    />
                  );
                })}
              </div>

              <div className="flex items-center justify-between cos-mono text-[11px] cos-muted">
                <span>{autoCut ? "Dead air stripped: -2.4s" : "Original pacing kept"}</span>
                <span>FFmpeg · 1080p · 9:16</span>
              </div>
            </div>

            {/* Right: Clean Hairline Editorial Rows */}
            <div
              className="lg:col-span-6 divide-y border-t border-b"
              style={{ borderColor: "var(--border)" }}
            >
              <div className="py-4 flex items-baseline justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold">Hinglish &amp; English captions</h3>
                  <p className="text-xs cos-muted mt-1">
                    Word-level sync with Gold Glow, Editorial, Comic Pop &amp; Dark Cinema presets.
                  </p>
                </div>
                <span className="cos-mono text-[11px] text-emerald-500 shrink-0">01</span>
              </div>

              <div className="py-4 flex items-baseline justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold">Smart 9:16 face tracking</h3>
                  <p className="text-xs cos-muted mt-1">
                    Keeps speakers centered automatically, with instant trim and crop tweaks in browser.
                  </p>
                </div>
                <span className="cos-mono text-[11px] text-emerald-500 shrink-0">02</span>
              </div>

              <div className="py-4 flex items-baseline justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold">Automatic 24h / 72h cleanup</h3>
                  <p className="text-xs cos-muted mt-1">
                    Clips stay ready to download, then auto-delete cleanly so your storage never bloats.
                  </p>
                </div>
                <span className="cos-mono text-[11px] text-emerald-500 shrink-0">03</span>
              </div>
            </div>
          </div>
        </section>

        {/* Unified Architectural Pricing Grid */}
        <section
          id="pricing"
          className="border-t py-14 sm:py-16 space-y-8"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold cos-tight">Simple pricing.</h2>
              <p className="text-sm cos-muted mt-1">
                Pay for processing minutes. Zero watermarks on every plan.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div
                className="flex items-center p-0.5 rounded-md border cos-mono text-[11px]"
                style={{ borderColor: "var(--border)" }}
              >
                <button
                  type="button"
                  onClick={() => setCurrency("INR")}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                    currency === "INR" ? "cos-btn-primary" : "cos-muted"
                  }`}
                >
                  ₹
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency("USD")}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                    currency === "USD" ? "cos-btn-primary" : "cos-muted"
                  }`}
                >
                  $
                </button>
              </div>
              <div
                className="flex items-center p-0.5 rounded-md border text-[11px]"
                style={{ borderColor: "var(--border)" }}
              >
                <button
                  type="button"
                  onClick={() => setCycle("monthly")}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                    cycle === "monthly" ? "cos-btn-primary" : "cos-muted"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setCycle("yearly")}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                    cycle === "yearly" ? "cos-btn-primary" : "cos-muted"
                  }`}
                >
                  Yearly
                </button>
              </div>
            </div>
          </div>

          <div
            className="grid grid-cols-1 md:grid-cols-3 border rounded-xl overflow-hidden divide-y md:divide-y-0 md:divide-x"
            style={{ borderColor: "var(--border)" }}
          >
            {PLANS.map((p) => (
              <div
                key={p.id}
                className="p-6 sm:p-7 flex flex-col justify-between gap-7"
                style={{
                  borderColor: "var(--border)",
                  backgroundColor: p.popular
                    ? "color-mix(in srgb, var(--surface) 75%, transparent)"
                    : "transparent",
                }}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{p.name}</span>
                    {p.popular && (
                      <span className="cos-mono text-[10px] text-emerald-500">POPULAR</span>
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
                  <ul className="space-y-2 text-xs cos-muted pt-1">
                    <li>{p.minutes}</li>
                    <li>{p.jobs}</li>
                    <li>{p.seats}</li>
                  </ul>
                </div>

                <Link
                  href={`/signup?plan=${p.id}`}
                  className={`w-full py-2.5 rounded-lg text-center text-xs font-semibold transition-opacity ${
                    p.popular ? "cos-btn-primary" : "border hover:opacity-80"
                  }`}
                  style={!p.popular ? { borderColor: "var(--border)" } : undefined}
                >
                  Get {p.name}
                </Link>
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
