import type { Metadata } from "next";
import Link from "next/link";
import { ThemeToggle } from "../../components/ThemeToggle";
import { SiteFooter } from "../../components/SiteFooter";

export const metadata: Metadata = {
  title: 'Best Opus Clip Alternative in India (Starts at ₹299/mo)',
  description: 'Looking for an Opus Clip alternative in India with INR pricing, UPI payments, and native Hinglish captions? Compare Splicen starting at ₹299/month.',
  alternates: { canonical: "/opus-clip-alternative-india" },
  openGraph: {
    title: "Best Opus Clip Alternative in India (Starts at ₹299/mo) | Splicen",
    description: 'Looking for an Opus Clip alternative in India with INR pricing, UPI payments, and native Hinglish captions? Compare Splicen starting at ₹299/month.',
    url: "https://www.splicen.in/opus-clip-alternative-india",
  },
};

export default function SeoLandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bg) 82%, transparent)",
          borderColor: "var(--border)",
        }}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <img src="/favicon.svg" alt="Splicen" className="w-6 h-6 rounded" />
            <span>Splicen</span>
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/signup"
              className="px-3.5 py-1.5 rounded-md text-xs font-medium"
              style={{ backgroundColor: "var(--fg)", color: "var(--bg)" }}
            >
              Start Clipping
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-16 sm:py-24">
        <p className="cos-mono text-xs uppercase tracking-widest cos-muted mb-4">Opus Clip Alternative · India</p>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] mb-5">
          The AI video clipper built for Indian creators — at ₹299/mo.
        </h1>
        <p className="text-base sm:text-lg cos-muted max-w-2xl leading-relaxed mb-8">
          Skip $29/month USD subscriptions and broken Hindi subtitles. Splicen gives Indian podcasters, editors, and agencies AI hook clipping, Auto-Cut silences, and native Hinglish captions with fast Mumbai servers and INR billing via Razorpay.
        </p>

        <div className="flex flex-wrap items-center gap-3 mb-16">
          <Link
            href="/signup"
            className="px-5 py-2.5 rounded-md text-sm font-medium"
            style={{ backgroundColor: "var(--fg)", color: "var(--bg)" }}
          >
            Paste a YouTube Link →
          </Link>
          <Link
            href="/#pricing"
            className="px-5 py-2.5 rounded-md text-sm font-medium border"
            style={{ borderColor: "var(--border)" }}
          >
            View Plans (from ₹299/mo)
          </Link>
        </div>

        <section className="mb-16">
          <div className="py-6 border-t grid sm:grid-cols-[80px_1fr] gap-2 sm:gap-6" style={{ borderColor: "var(--border)" }}>
            <span className="cos-mono text-xs cos-muted">01</span>
            <div>
              <h2 className="text-lg font-semibold tracking-tight mb-1.5">Indian INR pricing with UPI & Cards</h2>
              <p className="text-sm cos-muted leading-relaxed">Start on Creator at ₹299/mo (120 mins), scale to Pro at ₹799/mo (450 mins, 3 seats), or run Agency at ₹2,499/mo (1,500 mins, 15 seats) — zero USD forex fees.</p>
            </div>
          </div>
          <div className="py-6 border-t grid sm:grid-cols-[80px_1fr] gap-2 sm:gap-6" style={{ borderColor: "var(--border)" }}>
            <span className="cos-mono text-xs cos-muted">02</span>
            <div>
              <h2 className="text-lg font-semibold tracking-tight mb-1.5">Native Hinglish captions out of the box</h2>
              <p className="text-sm cos-muted leading-relaxed">While US-first tools struggle with Hinglish podcasts and desi slang, Splicen is tuned specifically for Hindi-English creators.</p>
            </div>
          </div>
          <div className="py-6 border-t grid sm:grid-cols-[80px_1fr] gap-2 sm:gap-6" style={{ borderColor: "var(--border)" }}>
            <span className="cos-mono text-xs cos-muted">03</span>
            <div>
              <h2 className="text-lg font-semibold tracking-tight mb-1.5">Mumbai-hosted fast uploads & downloads</h2>
              <p className="text-sm cos-muted leading-relaxed">Media storage and rendering run in AWS Mumbai (ap-south-1) so uploading raw footage and downloading finished Reels feels instant on Indian networks.</p>
            </div>
          </div>
          <div className="py-6 border-t grid sm:grid-cols-[80px_1fr] gap-2 sm:gap-6" style={{ borderColor: "var(--border)" }}>
            <span className="cos-mono text-xs cos-muted">04</span>
            <div>
              <h2 className="text-lg font-semibold tracking-tight mb-1.5">Auto-Cut silences + Smart Face Crop included</h2>
              <p className="text-sm cos-muted leading-relaxed">Tighten dead air and keep speakers centered in 9:16 without paying extra for add-on tiers.</p>
            </div>
          </div>
        </section>

        <section className="mb-16">
          <p className="cos-mono text-xs uppercase tracking-widest cos-muted mb-4">FAQ</p>
          <div className="py-5 border-t" style={{ borderColor: "var(--border)" }}>
            <h3 className="text-base font-medium mb-1.5">How is Splicen priced compared to Opus Clip?</h3>
            <p className="text-sm cos-muted leading-relaxed">Splicen starts at ₹299/month (~$3.50) for 120 minutes of processing, making it a fraction of USD-priced clippers for Indian solo creators and agencies.</p>
          </div>
          <div className="py-5 border-t" style={{ borderColor: "var(--border)" }}>
            <h3 className="text-base font-medium mb-1.5">Can I pay with UPI?</h3>
            <p className="text-sm cos-muted leading-relaxed">Yes. All plans support UPI, debit/credit cards, and netbanking through Razorpay.</p>
          </div>
        </section>

        <section className="pt-8 border-t" style={{ borderColor: "var(--border)" }}>
          <p className="cos-mono text-xs uppercase tracking-widest cos-muted mb-4">More on Splicen</p>
          <div className="flex flex-wrap gap-6">
            <Link href="/youtube-to-reels" className="text-sm underline underline-offset-4 cos-muted hover:opacity-80">
              YouTube to Reels Converter →
            </Link>
            <Link href="/hinglish-captions" className="text-sm underline underline-offset-4 cos-muted hover:opacity-80">
              Hinglish Captions Generator →
            </Link>
            <Link href="/" className="text-sm underline underline-offset-4 cos-muted hover:opacity-80">
              Back to Splicen Home →
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
