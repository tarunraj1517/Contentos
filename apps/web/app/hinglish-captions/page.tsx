import type { Metadata } from "next";
import Link from "next/link";
import { ThemeToggle } from "../../components/ThemeToggle";
import { SiteFooter } from "../../components/SiteFooter";

export const metadata: Metadata = {
  title: 'Hinglish Captions Generator for Instagram Reels & Shorts',
  description: 'Auto-generate word-level Romanized Hinglish and Hindi captions for Instagram Reels, YouTube Shorts, and podcasts. Built for Indian creators.',
  alternates: { canonical: "/hinglish-captions" },
  openGraph: {
    title: "Hinglish Captions Generator for Instagram Reels & Shorts | Splicen",
    description: 'Auto-generate word-level Romanized Hinglish and Hindi captions for Instagram Reels, YouTube Shorts, and podcasts. Built for Indian creators.',
    url: "https://www.splicen.in/hinglish-captions",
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
        <p className="cos-mono text-xs uppercase tracking-widest cos-muted mb-4">Hinglish Auto Captions</p>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] mb-5">
          Word-level Hinglish captions that actually read like India speaks.
        </h1>
        <p className="text-base sm:text-lg cos-muted max-w-2xl leading-relaxed mb-8">
          Most global AI clippers mangle Hindi speech into broken Devanagari or awkward English. Splicen transcribes Hindi and English audio and outputs clean, rhythmic Romanized Hinglish captions synced word-by-word.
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
              <h2 className="text-lg font-semibold tracking-tight mb-1.5">Built for Hindi + English code-switching</h2>
              <p className="text-sm cos-muted leading-relaxed">Indian creators mix Hindi and English in every sentence. Splicen keeps natural Hinglish phrasing readable without robotic literal translations.</p>
            </div>
          </div>
          <div className="py-6 border-t grid sm:grid-cols-[80px_1fr] gap-2 sm:gap-6" style={{ borderColor: "var(--border)" }}>
            <span className="cos-mono text-xs cos-muted">02</span>
            <div>
              <h2 className="text-lg font-semibold tracking-tight mb-1.5">Word-by-word highlight timing</h2>
              <p className="text-sm cos-muted leading-relaxed">Every word pops in sync with your voice so viewers watching on mute stay hooked through the entire Reel.</p>
            </div>
          </div>
          <div className="py-6 border-t grid sm:grid-cols-[80px_1fr] gap-2 sm:gap-6" style={{ borderColor: "var(--border)" }}>
            <span className="cos-mono text-xs cos-muted">03</span>
            <div>
              <h2 className="text-lg font-semibold tracking-tight mb-1.5">Creator-grade typography presets</h2>
              <p className="text-sm cos-muted leading-relaxed">Switch between high-contrast Podcast Gold Glow, clean monochrome, and bold hook layouts with customizable size and vertical placement.</p>
            </div>
          </div>
        </section>

        <section className="mb-16">
          <p className="cos-mono text-xs uppercase tracking-widest cos-muted mb-4">FAQ</p>
          <div className="py-5 border-t" style={{ borderColor: "var(--border)" }}>
            <h3 className="text-base font-medium mb-1.5">Can I generate both English and Hinglish captions?</h3>
            <p className="text-sm cos-muted leading-relaxed">Yes. Choose English, Hindi, or Hinglish directly inside AI Studio before rendering your clips.</p>
          </div>
          <div className="py-5 border-t" style={{ borderColor: "var(--border)" }}>
            <h3 className="text-base font-medium mb-1.5">Are captions burned into the MP4?</h3>
            <p className="text-sm cos-muted leading-relaxed">Yes, captions are rendered cleanly into the exported 9:16 MP4 so they look identical across Instagram, YouTube Shorts, and WhatsApp.</p>
          </div>
        </section>

        <section className="pt-8 border-t" style={{ borderColor: "var(--border)" }}>
          <p className="cos-mono text-xs uppercase tracking-widest cos-muted mb-4">More on Splicen</p>
          <div className="flex flex-wrap gap-6">
            <Link href="/youtube-to-reels" className="text-sm underline underline-offset-4 cos-muted hover:opacity-80">
              YouTube to Reels Converter →
            </Link>
            <Link href="/opus-clip-alternative-india" className="text-sm underline underline-offset-4 cos-muted hover:opacity-80">
              Opus Clip Alternative in India →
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
