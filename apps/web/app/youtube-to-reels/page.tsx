import type { Metadata } from "next";
import Link from "next/link";
import { ThemeToggle } from "../../components/ThemeToggle";
import { SiteFooter } from "../../components/SiteFooter";

export const metadata: Metadata = {
  title: 'YouTube Video to Instagram Reels & Shorts Converter (AI)',
  description: 'Convert any YouTube link into 10 viral 9:16 Instagram Reels and YouTube Shorts automatically. AI hook detection, Auto-Cut silences, and Hinglish captions.',
  alternates: { canonical: "/youtube-to-reels" },
  openGraph: {
    title: "YouTube Video to Instagram Reels & Shorts Converter (AI) | Splicen",
    description: 'Convert any YouTube link into 10 viral 9:16 Instagram Reels and YouTube Shorts automatically. AI hook detection, Auto-Cut silences, and Hinglish captions.',
    url: "https://www.splicen.in/youtube-to-reels",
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
        <p className="cos-mono text-xs uppercase tracking-widest cos-muted mb-4">YouTube to Reels AI</p>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] mb-5">
          Turn any YouTube video into 10 viral Instagram Reels.
        </h1>
        <p className="text-base sm:text-lg cos-muted max-w-2xl leading-relaxed mb-8">
          Stop scrubbing through 45-minute podcasts and vlogs manually. Paste a YouTube URL into Splicen and get vertical 9:16 clips with active speaker framing, cut silences, and burned-in captions in minutes.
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
              <h2 className="text-lg font-semibold tracking-tight mb-1.5">Paste your YouTube link or upload MP4</h2>
              <p className="text-sm cos-muted leading-relaxed">Drop any public YouTube video, Shorts, or podcast episode URL. Splicen fetches and transcribes the full audio on Mumbai servers for fast processing.</p>
            </div>
          </div>
          <div className="py-6 border-t grid sm:grid-cols-[80px_1fr] gap-2 sm:gap-6" style={{ borderColor: "var(--border)" }}>
            <span className="cos-mono text-xs cos-muted">02</span>
            <div>
              <h2 className="text-lg font-semibold tracking-tight mb-1.5">AI finds the highest-retention hooks</h2>
              <p className="text-sm cos-muted leading-relaxed">Our scoring engine locates punchlines, contrarian takes, and complete story arcs so every clip starts with a hook instead of mid-sentence.</p>
            </div>
          </div>
          <div className="py-6 border-t grid sm:grid-cols-[80px_1fr] gap-2 sm:gap-6" style={{ borderColor: "var(--border)" }}>
            <span className="cos-mono text-xs cos-muted">03</span>
            <div>
              <h2 className="text-lg font-semibold tracking-tight mb-1.5">Auto-Cut silences & 9:16 Smart Face Crop</h2>
              <p className="text-sm cos-muted leading-relaxed">Dead pauses are tightened automatically and the active speaker stays centered in crisp 1080×1920 vertical framing.</p>
            </div>
          </div>
          <div className="py-6 border-t grid sm:grid-cols-[80px_1fr] gap-2 sm:gap-6" style={{ borderColor: "var(--border)" }}>
            <span className="cos-mono text-xs cos-muted">04</span>
            <div>
              <h2 className="text-lg font-semibold tracking-tight mb-1.5">Burned-in English, Hindi, or Hinglish captions</h2>
              <p className="text-sm cos-muted leading-relaxed">Pick from creator-tested caption styles like Podcast Gold Glow and download ready-to-post MP4s immediately.</p>
            </div>
          </div>
        </section>

        <section className="mb-16">
          <p className="cos-mono text-xs uppercase tracking-widest cos-muted mb-4">FAQ</p>
          <div className="py-5 border-t" style={{ borderColor: "var(--border)" }}>
            <h3 className="text-base font-medium mb-1.5">Does Splicen work with long Hindi & English podcasts?</h3>
            <p className="text-sm cos-muted leading-relaxed">Yes. Splicen handles multi-minute YouTube podcasts, interviews, and talking-head videos in Hindi, Hinglish, and English.</p>
          </div>
          <div className="py-5 border-t" style={{ borderColor: "var(--border)" }}>
            <h3 className="text-base font-medium mb-1.5">Do I need to install any video editor?</h3>
            <p className="text-sm cos-muted leading-relaxed">No. Everything runs in the cloud and works right from your phone or laptop browser.</p>
          </div>
          <div className="py-5 border-t" style={{ borderColor: "var(--border)" }}>
            <h3 className="text-base font-medium mb-1.5">What aspect ratio are the exported clips?</h3>
            <p className="text-sm cos-muted leading-relaxed">Every clip is rendered in 9:16 vertical MP4 format ready for Instagram Reels, YouTube Shorts, and Snapchat Spotlight.</p>
          </div>
        </section>

        <section className="pt-8 border-t" style={{ borderColor: "var(--border)" }}>
          <p className="cos-mono text-xs uppercase tracking-widest cos-muted mb-4">More on Splicen</p>
          <div className="flex flex-wrap gap-6">
            <Link href="/hinglish-captions" className="text-sm underline underline-offset-4 cos-muted hover:opacity-80">
              Hinglish Captions Generator →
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
