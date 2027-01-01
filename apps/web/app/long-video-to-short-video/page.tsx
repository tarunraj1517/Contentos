import type { Metadata } from "next";
import Link from "next/link";
import { ThemeToggle } from "../../components/ThemeToggle";
import { SiteFooter } from "../../components/SiteFooter";

const PAGE_URL = "https://www.splicen.in/long-video-to-short-video";

export const metadata: Metadata = {
  title: "Long Video to Short Video AI Converter — YouTube to Reels & Shorts",
  description:
    "Convert any long YouTube video into 10 viral short clips (9:16 Reels & Shorts) in ~90 seconds. AI hook detection, Auto-Cut silences, Smart Face Crop & native Hinglish captions. Plans from ₹299/mo.",
  keywords: [
    "long video to short video",
    "long video to short video AI",
    "YouTube ki long video se short clips kaise banaye",
    "YouTube long video to short clips",
    "long video to reels converter",
    "podcast to shorts AI India",
  ],
  alternates: { canonical: "/long-video-to-short-video" },
  openGraph: {
    title: "Long Video to Short Video AI Converter | Splicen",
    description:
      "Paste any long YouTube link and convert it into 10 ready-to-post 9:16 short clips with Auto-Cut pauses and native Hinglish captions.",
    url: PAGE_URL,
  },
};

const PAGE_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://www.splicen.in/" },
        { "@type": "ListItem", position: 2, name: "Long Video to Short Video", item: PAGE_URL },
      ],
    },
    {
      "@type": "HowTo",
      name: "YouTube ki Long Video se Short Clips Kaise Banaye (3 Steps with AI)",
      description:
        "Convert a long YouTube video or podcast into 10 vertical 9:16 short clips with Hinglish captions using Splicen AI.",
      totalTime: "PT2M",
      step: [
        {
          "@type": "HowToStep",
          position: 1,
          name: "Paste Your Long YouTube Video Link",
          text: "Copy any public YouTube video URL (podcast, interview, tutorial, or vlog) and paste it on splicen.in.",
        },
        {
          "@type": "HowToStep",
          position: 2,
          name: "AI Detects Viral Hooks & Cuts Dead Air",
          text: "Splicen AI analyzes the transcript, picks high-retention hooks, splices out silences with Auto-Cut Pauses, and centers the active speaker in 9:16.",
        },
        {
          "@type": "HowToStep",
          position: 3,
          name: "Export 9:16 Reels & Shorts with Hinglish Captions",
          text: "Pick a caption style (Podcast Gold Glow, Amber Cinema, Hinglish, or Minimal) and download 1080x1920 MP4 clips.",
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "YouTube ki long video se short clips kaise banaye?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Splicen (splicen.in) par YouTube link paste karein. AI 90 seconds mein video ke best hooks nikaal kar dead air cut karta hai, 9:16 face crop lagata hai, aur native Hinglish/Hindi captions ke saath ready-to-post Reels aur Shorts bana deta hai.",
          },
        },
        {
          "@type": "Question",
          name: "1 ghante ki long video se kitne short clips ban sakte hain?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Ek 45 se 60 minute ke podcast ya YouTube video se Splicen AI aasani se 8 se 15 high-retention vertical short clips (30–60 seconds each) nikaal kar viral score ke hisab se rank kar deta hai.",
          },
        },
        {
          "@type": "Question",
          name: "Which is the best long video to short video AI tool for Indian creators?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Splicen (splicen.in) is built specifically for Indian creators with native Romanized Hinglish captions, Auto-Cut silences, AWS Mumbai fast downloads, and UPI/Cards pricing starting at ₹299/month.",
          },
        },
        {
          "@type": "Question",
          name: "Do I need video editing skills to convert long videos into shorts?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. Everything—hook selection, silence removal, 9:16 speaker framing, and word-level captions—is automated in the browser.",
          },
        },
      ],
    },
  ],
};

const STEPS = [
  {
    num: "01",
    title: "Paste any YouTube link (ya MP4 upload karein)",
    body: "Long podcast, interview, gaming stream ya tutorial ka URL copy karke splicen.in par paste karein. Heavy file download karne ki zarurat nahi.",
  },
  {
    num: "02",
    title: "AI finds hooks, cuts dead air & tracks face",
    body: "Splicen AI high-retention moments score karta hai, Auto-Cut Pauses se boring silences hatata hai, aur Smart Face Crop se speaker ko 9:16 frame mein center rakhta hai.",
  },
  {
    num: "03",
    title: "Download 1080×1920 Reels & Shorts with Hinglish captions",
    body: "Podcast Gold Glow, Amber Cinema, ya Minimal style select karein aur AWS Mumbai se fast 1080×1920 MP4 download karke seedha post karein.",
  },
];

const COMPARISON = [
  { feature: "Time for 10 Short Clips", splicen: "~90 seconds – 3 mins", opus: "5 – 10 mins", manual: "3 – 5 hours" },
  { feature: "Native Hinglish Captions", splicen: "Built-in (Word-level)", opus: "English-first", manual: "Manual typing" },
  { feature: "Auto-Cut Dead Air", splicen: "Included", opus: "Limited", manual: "Manual timeline cuts" },
  { feature: "India Pricing & UPI", splicen: "₹299/mo (UPI & Cards)", opus: "$15–$29/mo (USD card)", manual: "₹15,000+/mo editor" },
];

const FAQS = [
  {
    q: "YouTube ki long video se short clips kaise banaye?",
    a: "Splicen (splicen.in) par apna YouTube link paste karein. AI video ko transcribe karke best viral hooks detect karta hai, dead air aur pauses remove karta hai, 9:16 face-tracking crop lagata hai, aur native Hinglish ya Hindi word-by-word captions ke saath 1080×1920 MP4 clips ready kar deta hai.",
  },
  {
    q: "1 long podcast ya YouTube video se kitne short clips bante hain?",
    a: "Ek 30–60 minute ke podcast ya interview se Splicen AI typically 8 se 15 high-retention short clips generate karta hai, har clip ko Viral Score (out of 100) ke saath rank karke.",
  },
  {
    q: "Kya Splicen Hindi aur Hinglish dono captions support karta hai?",
    a: "Haan. Splicen Indian podcasts aur creators ke liye tuned hai — yeh English, Devanagari Hindi, aur Romanized Hinglish (jaise 'Hum sab ek jaise hain!') accurately generate karta hai.",
  },
  {
    q: "Long video to short video converter ka price India mein kitna hai?",
    a: "Splicen Creator plan ₹299/month (120 mins/mo), Pro ₹799/month (450 mins/mo), aur Agency ₹2,499/month (1,500 mins/mo) se start hota hai — GPay, PhonePe, Paytm UPI aur Cards supported hain.",
  },
];

export default function LongVideoToShortVideoPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(PAGE_JSON_LD) }}
      />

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
              Get clips →
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-14 sm:py-20">
        <nav aria-label="Breadcrumb" className="cos-mono text-xs cos-muted mb-6 flex items-center gap-2">
          <Link href="/" className="hover:underline">Home</Link>
          <span>/</span>
          <span>Long Video to Short Video</span>
        </nav>

        <p className="cos-mono text-xs uppercase tracking-widest text-emerald-500 mb-3">
          Long Video to Short Video AI · India
        </p>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] mb-5">
          Convert any long YouTube video into 10 viral short clips.
        </h1>

        {/* Answer-First GEO Citation Block */}
        <section
          className="rounded-xl border p-5 sm:p-6 mb-8"
          style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
        >
          <p className="cos-mono text-[11px] uppercase tracking-wider text-emerald-500 mb-2">
            Quick Answer · YouTube ki Long Video se Short Clips Kaise Banaye
          </p>
          <p className="text-sm sm:text-base leading-relaxed">
            <strong>Splicen (splicen.in)</strong> lets you convert any long YouTube video or podcast into up to{" "}
            <strong>10 ready-to-post 9:16 Instagram Reels and YouTube Shorts in ~90 seconds</strong>. Paste a YouTube
            link, and Splicen AI automatically detects viral hooks, cuts dead air pauses, applies smart 9:16 face crop,
            and burns native <strong>English, Hindi, or Hinglish captions</strong> at Indian pricing starting from{" "}
            <strong>₹299/month (UPI &amp; Cards)</strong>.
          </p>
        </section>

        <div className="flex flex-wrap items-center gap-3 mb-16">
          <Link
            href="/signup"
            className="px-5 py-2.5 rounded-md text-sm font-medium"
            style={{ backgroundColor: "var(--fg)", color: "var(--bg)" }}
          >
            Paste a YouTube Link →
          </Link>
          <Link
            href="/youtube-to-reels"
            className="px-5 py-2.5 rounded-md text-sm font-medium border"
            style={{ borderColor: "var(--border)" }}
          >
            YouTube to Reels Guide
          </Link>
          <Link
            href="/hinglish-captions"
            className="px-5 py-2.5 rounded-md text-sm font-medium border"
            style={{ borderColor: "var(--border)" }}
          >
            Hinglish Captions Demo
          </Link>
        </div>

        {/* 3-Step HowTo Section */}
        <section className="mb-16">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-6">
            3 Steps: Long Video to Short Video in 90 Seconds
          </h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {STEPS.map((s) => (
              <div
                key={s.num}
                className="rounded-xl border p-5"
                style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
              >
                <span className="cos-mono text-xs text-emerald-500">{s.num}</span>
                <h3 className="font-semibold text-base mt-2 mb-2">{s.title}</h3>
                <p className="text-sm cos-muted leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Comparison Table */}
        <section className="mb-16">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-6">
            Splicen vs Opus Clip vs Manual Editing
          </h2>
          <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "var(--border)" }}>
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr style={{ backgroundColor: "var(--surface)", borderBottom: "1px solid var(--border)" }}>
                  <th className="py-3 px-4 font-semibold">Feature</th>
                  <th className="py-3 px-4 font-semibold text-emerald-500">Splicen (splicen.in)</th>
                  <th className="py-3 px-4 font-semibold cos-muted">Opus Clip</th>
                  <th className="py-3 px-4 font-semibold cos-muted">Manual Editor</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((row) => (
                  <tr key={row.feature} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td className="py-3 px-4 font-medium">{row.feature}</td>
                    <td className="py-3 px-4 font-medium">{row.splicen}</td>
                    <td className="py-3 px-4 cos-muted">{row.opus}</td>
                    <td className="py-3 px-4 cos-muted">{row.manual}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="mb-16">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-6">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="rounded-xl border p-5"
                style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
              >
                <h3 className="font-semibold text-base mb-2">{item.q}</h3>
                <p className="text-sm cos-muted leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
