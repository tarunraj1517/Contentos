"use client";
import { useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "../components/ThemeToggle";
import { ShowcaseReels } from "../components/ShowcaseReels";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Upload or link your video",
    detail: "Direct encrypted S3 upload or supported video links validated cleanly against your monthly plan.",
  },
  {
    step: "02",
    title: "AI Clip Generator scores viral moments",
    detail: "Speech recognition detects strong hooks, narrative arcs, and self-contained short clips automatically.",
  },
  {
    step: "03",
    title: "Style Captions, Reframe & Apply Brand Kit",
    detail: "Word-level English, Hindi, and Hinglish subtitles, 9:16 vertical framing, and reusable channel branding.",
  },
  {
    step: "04",
    title: "Export 1080p & plan in Post Planner",
    detail: "Zero-watermark cloud rendering with tailored Instagram Reels, YouTube Shorts, and TikTok captions.",
  },
];

const STUDIO_TABS = [
  {
    id: "ai-studio",
    label: "AI Clip Generator",
    heading: "Detect publish-ready vertical clips from one long-form recording",
    captionLine: ["THE", "HOOK", "MATTERS", "MOST"],
    highlightIdx: 1,
    meta: "Score 96/100 · 00:42 duration · 9:16 Vertical",
    tracks: [
      { label: "Video (9:16)", width: "88%", offset: "4%" },
      { label: "Auto Captions", width: "82%", offset: "6%" },
      { label: "Brand Overlay", width: "92%", offset: "2%" },
    ],
  },
  {
    id: "captions",
    label: "Caption Styles",
    heading: "Word-by-word animated captions in English, Hindi, and Hinglish",
    captionLine: ["EVERY", "WORD", "SYNCED", "CLEANLY"],
    highlightIdx: 2,
    meta: "10+ Viral Presets · Crisp Devanagari & Latin fonts",
    tracks: [
      { label: "Speech Track", width: "90%", offset: "2%" },
      { label: "Word Timings", width: "86%", offset: "5%" },
      { label: "Style Preset", width: "76%", offset: "10%" },
    ],
  },
  {
    id: "editor",
    label: "Video Editor",
    heading: "Simple trim, speaker reframing, and live preview in one clean studio",
    captionLine: ["FRAME", "LOCKED", "ON", "SPEAKER"],
    highlightIdx: 0,
    meta: "Focus X: 52% · Focus Y: 44% · 1080×1920 HD",
    tracks: [
      { label: "Main Cut", width: "74%", offset: "12%" },
      { label: "Caption Layer", width: "80%", offset: "10%" },
      { label: "Brand Logo", width: "94%", offset: "2%" },
    ],
  },
  {
    id: "brand",
    label: "Brand Kit",
    heading: "Apply your logo, typography, and accent colors across every export",
    captionLine: ["ONE", "KIT", "EVERY", "CHANNEL"],
    highlightIdx: 3,
    meta: "Multi-channel Brand Kits · Zero watermark on every plan",
    tracks: [
      { label: "Primary Font", width: "84%", offset: "8%" },
      { label: "Logo Safe Zone", width: "96%", offset: "2%" },
      { label: "Color Accent", width: "68%", offset: "14%" },
    ],
  },
];

const CAPABILITIES = [
  {
    title: "AI Clip Generator",
    detail: "Automatically finds hooks, punchlines, and complete stories and previews every clip right on the page.",
  },
  {
    title: "English, Hindi & Hinglish Captions",
    detail: "Choose your exact caption language and pick from 10+ viral word-highlight subtitle styles.",
  },
  {
    title: "Simple Video Editor",
    detail: "Trim start and end points, center the speaker with Focus X/Y, and export in crisp 1080p HD.",
  },
  {
    title: "Multi-Channel Brand Kit",
    detail: "Save separate logos, fonts, and subtitle presets for every channel or agency client.",
  },
  {
    title: "Post Planner & Social Captions",
    detail: "Track clips from Idea to Published and write ready-to-paste captions for Reels, Shorts, and TikTok.",
  },
  {
    title: "Team Members",
    detail: "Invite editors, admins, and viewers under clean role-based permissions on Pro and Agency plans.",
  },
];

const PRICING_TIERS = [
  {
    id: "creator",
    name: "Creator",
    tag: "Solo creators",
    popular: true,
    monthly: { INR: "₹299", USD: "$12" },
    yearly: { INR: "₹2,870", USD: "$115" },
    features: [
      "120 processing min / month (2 hrs video)",
      "1080p clean export (zero watermark)",
      "English, Hindi & Hinglish Auto Captions",
      "20 GB storage · Brand Kit & Post Planner",
    ],
    cta: "Start Creator Plan",
  },
  {
    id: "pro",
    name: "Pro",
    tag: "Active channels",
    monthly: { INR: "₹799", USD: "$29" },
    yearly: { INR: "₹7,670", USD: "$278" },
    features: [
      "450 processing min / month (7.5 hrs video)",
      "1080p clean export (zero watermark)",
      "100 GB storage · 4 concurrent jobs",
      "3 Team Members seats",
    ],
    cta: "Start Pro Plan",
  },
  {
    id: "agency",
    name: "Agency",
    tag: "Teams & studios",
    monthly: { INR: "₹2,499", USD: "$79" },
    yearly: { INR: "₹23,990", USD: "$758" },
    features: [
      "1,500 processing min / month (25 hrs video)",
      "Priority 1080p queue (zero watermark)",
      "500 GB storage · 8 concurrent jobs",
      "15 Team Members seats",
    ],
    cta: "Start Agency Plan",
  },
];

const FAQS = [
  {
    q: "Are all exports completely watermark-free?",
    a: "Yes. Every ContentOS plan (Creator, Pro, and Agency) exports clean 1080p HD clips with zero platform watermark.",
  },
  {
    q: "What are monthly processing minutes?",
    a: "Processing minutes count the length of the source videos you upload. For example, a 10-minute video uses 10 minutes from your monthly quota regardless of how many clips you cut from it.",
  },
  {
    q: "Which caption languages are supported?",
    a: "Choose English, Hindi (Devanagari), or Hinglish directly inside AI Clip Generator and Video Editor, paired with 10+ viral subtitle style presets.",
  },
  {
    q: "How long are generated clips stored?",
    a: "To keep your workspace fast and clutter-free, downloaded clips stay available for 24 hours after download, and un-downloaded clips remain available for 72 hours.",
  },
];

export default function HomePage() {
  const [activeTab, setActiveTab] = useState(STUDIO_TABS[0].id);
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const currentTab = STUDIO_TABS.find((t) => t.id === activeTab) || STUDIO_TABS[0];

  return (
    <div className="cos-public min-h-screen bg-[#F9F8F6] text-[#111318]">
      <header className="border-b border-[#E4E2DC] bg-[#F9F8F6]/95 backdrop-blur sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="font-semibold tracking-tight text-lg text-[#111318]">
            ContentOS
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm text-[#525866]">
            <a href="#showcase" className="hover:text-[#111318] transition-colors">
              Showcase
            </a>
            <a href="#workflow" className="hover:text-[#111318] transition-colors">
              How It Works
            </a>
            <a href="#studio" className="hover:text-[#111318] transition-colors">
              Features
            </a>
            <a href="#plans" className="hover:text-[#111318] transition-colors">
              Pricing
            </a>
            <a href="#faq" className="hover:text-[#111318] transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle variant="public" />
            <Link href="/login" className="text-sm font-medium text-[#111318] px-2.5 py-2">
              Log in
            </Link>
            <Link
              href="/signup"
              className="text-sm font-medium bg-[#1D4ED8] hover:bg-[#1E40AF] text-white px-4 py-2 rounded-md transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 sm:px-6 pt-16 sm:pt-20 pb-24 space-y-24">
        {/* Hero */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-mono uppercase tracking-widest text-[#1D4ED8]">
              Creator Production Workspace
            </p>
            <h1
              className="text-5xl sm:text-6xl leading-[1.05] tracking-tight text-[#111318]"
              style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
            >
              One video. Multiple content. One workspace.
            </h1>
            <p className="text-base sm:text-lg text-[#525866] leading-relaxed">
              Turn podcasts, interviews, and long-form videos into clean 1080p vertical shorts with AI Clip Generator,
              English/Hindi/Hinglish Auto Captions, a simple Video Editor, and reusable Brand Kits.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/signup"
                className="cos-primary-btn bg-[#111318] hover:bg-[#232938] text-white text-sm font-medium px-5 py-3 rounded-md transition-colors"
              >
                Start Clipping Now
              </Link>
              <Link
                href="/dashboard/editor"
                className="border border-[#D4D1C9] bg-white hover:bg-[#F3F1EC] text-[#111318] text-sm font-medium px-5 py-3 rounded-md transition-colors"
              >
                Preview Video Editor
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#E4E2DC]">
              <div>
                <p className="text-lg font-semibold font-mono text-[#111318]">0%</p>
                <p className="text-xs text-[#525866]">Watermark on exports</p>
              </div>
              <div>
                <p className="text-lg font-semibold font-mono text-[#111318]">3</p>
                <p className="text-xs text-[#525866]">EN / HI / Hinglish</p>
              </div>
              <div>
                <p className="text-lg font-semibold font-mono text-[#111318]">1080p</p>
                <p className="text-xs text-[#525866]">Cloud HD rendering</p>
              </div>
            </div>
          </div>

          {/* Interactive Dark Studio Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl bg-[#0D0F14] border border-[#232938] text-[#F3F4F6] overflow-hidden shadow-xl">
              <div className="px-4 py-3 border-b border-[#232938] bg-[#11141C] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#2E3648]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#2E3648]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#2E3648]" />
                </div>
                <div className="flex flex-wrap gap-1">
                  {STUDIO_TABS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                        activeTab === t.id
                          ? "bg-[#1D4ED8] text-white"
                          : "text-[#8F98AD] hover:text-white hover:bg-[#1A202E]"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-5 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-5 aspect-[9/14] rounded-xl bg-[#141821] border border-[#232938] p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-[10px] font-mono text-[#8F98AD]">
                      <span>9:16 SAFE</span>
                      <span className="text-emerald-400">LIVE</span>
                    </div>
                    <div className="space-y-2 text-center py-6">
                      <div className="inline-flex flex-wrap justify-center gap-1.5 px-2">
                        {currentTab.captionLine.map((word, idx) => (
                          <span
                            key={word}
                            className={`px-1.5 py-0.5 rounded text-xs font-bold tracking-wide ${
                              idx === currentTab.highlightIdx
                                ? "bg-[#1D4ED8] text-white"
                                : "bg-black/50 text-[#F3F4F6]"
                            }`}
                          >
                            {word}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="h-1 rounded-full bg-[#232938] overflow-hidden">
                      <div className="h-full w-2/3 bg-[#1D4ED8]" />
                    </div>
                  </div>

                  <div className="sm:col-span-7 space-y-4">
                    <div>
                      <p className="text-[11px] font-mono uppercase tracking-wider text-[#60A5FA]">
                        {currentTab.label}
                      </p>
                      <h3 className="text-sm font-medium text-white mt-1 leading-snug">{currentTab.heading}</h3>
                      <p className="text-[11px] font-mono text-[#8F98AD] mt-2">{currentTab.meta}</p>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-[#232938]">
                      {currentTab.tracks.map((tr) => (
                        <div key={tr.label} className="space-y-1">
                          <div className="flex justify-between text-[10px] font-mono text-[#8F98AD]">
                            <span>{tr.label}</span>
                            <span>00:42</span>
                          </div>
                          <div className="h-4 rounded bg-[#141821] border border-[#232938] relative overflow-hidden">
                            <div
                              className="absolute top-0.5 bottom-0.5 rounded bg-[#1D4ED8]/70 border border-[#60A5FA]/50"
                              style={{ left: tr.offset, width: tr.width }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <ShowcaseReels />

        <section id="workflow" className="pt-12 border-t border-[#E4E2DC]">
          <div className="max-w-xl mb-10">
            <p className="text-xs font-mono uppercase tracking-widest text-[#1D4ED8] mb-2">How It Works</p>
            <h2
              className="text-3xl sm:text-4xl tracking-tight text-[#111318]"
              style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
            >
              From raw recording to scheduled shorts in four steps.
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WORKFLOW_STEPS.map((item) => (
              <div key={item.step} className="bg-white border border-[#E4E2DC] rounded-xl p-5">
                <span className="text-xs font-mono text-[#1D4ED8]">{item.step}</span>
                <h3 className="font-semibold text-base mt-2 mb-2 text-[#111318]">{item.title}</h3>
                <p className="text-sm text-[#525866] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="studio" className="pt-12 border-t border-[#E4E2DC]">
          <div className="max-w-xl mb-10">
            <p className="text-xs font-mono uppercase tracking-widest text-[#1D4ED8] mb-2">Features</p>
            <h2
              className="text-3xl sm:text-4xl tracking-tight text-[#111318]"
              style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
            >
              Everything a modern short-form team needs, without juggling five apps.
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CAPABILITIES.map((cap) => (
              <div key={cap.title} className="bg-white border border-[#E4E2DC] rounded-xl p-5 space-y-2">
                <h3 className="font-semibold text-base text-[#111318]">{cap.title}</h3>
                <p className="text-sm text-[#525866] leading-relaxed">{cap.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Paid-Only Pricing Section with Sleek ₹ / $ Symbol Toggle */}
        <section id="plans" className="pt-12 border-t border-[#E4E2DC]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-10">
            <div>
              <p className="text-xs font-mono uppercase tracking-widest text-[#1D4ED8] mb-2">Pricing</p>
              <h2
                className="text-3xl sm:text-4xl tracking-tight text-[#111318]"
                style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
              >
                Simple, watermark-free plans built for creators and teams.
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <div
                role="group"
                aria-label="Currency selector"
                className="inline-flex rounded-full bg-white border border-[#E4E2DC] p-1 text-sm font-medium"
              >
                <button
                  type="button"
                  onClick={() => setCurrency("INR")}
                  aria-label="Show prices in INR"
                  className={`w-9 h-7 rounded-full flex items-center justify-center transition-colors ${
                    currency === "INR" ? "bg-[#1D4ED8] text-white" : "text-[#525866]"
                  }`}
                >
                  ₹
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency("USD")}
                  aria-label="Show prices in USD"
                  className={`w-9 h-7 rounded-full flex items-center justify-center transition-colors ${
                    currency === "USD" ? "bg-[#1D4ED8] text-white" : "text-[#525866]"
                  }`}
                >
                  $
                </button>
              </div>

              <div className="inline-flex rounded-full bg-white border border-[#E4E2DC] p-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setCycle("monthly")}
                  className={`px-3 py-1 rounded-full transition-colors ${
                    cycle === "monthly" ? "bg-[#111318] text-white cos-primary-btn" : "text-[#525866]"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setCycle("yearly")}
                  className={`px-3 py-1 rounded-full transition-colors ${
                    cycle === "yearly" ? "bg-[#111318] text-white cos-primary-btn" : "text-[#525866]"
                  }`}
                >
                  Yearly (-20%)
                </button>
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-6">
            {PRICING_TIERS.map((p) => (
              <div
                key={p.id}
                className={`bg-white rounded-xl p-6 flex flex-col justify-between border ${
                  p.popular ? "border-[#1D4ED8] ring-1 ring-[#1D4ED8]/20" : "border-[#E4E2DC]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-[#525866]">{p.tag}</span>
                    {p.popular && (
                      <span className="px-2 py-0.5 rounded-full bg-[#1D4ED8]/10 text-[#1D4ED8] text-[10px] font-mono uppercase">
                        Most Popular
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-semibold mt-1 text-[#111318]">{p.name}</h3>
                  <div className="mt-4 pb-4 border-b border-[#E4E2DC]">
                    <span className="text-3xl font-semibold font-mono text-[#111318]">{p[cycle][currency]}</span>
                    <span className="text-xs text-[#525866]">/{cycle === "yearly" ? "year" : "month"}</span>
                  </div>
                  <ul className="mt-4 space-y-2 text-xs text-[#525866]">
                    {p.features.map((f) => (
                      <li key={f}>• {f}</li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/signup"
                  className={`mt-6 inline-block text-center text-sm font-medium py-2.5 rounded-md transition-colors ${
                    p.popular
                      ? "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
                      : "border border-[#D4D1C9] text-[#111318] hover:bg-[#111318] hover:text-white"
                  }`}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="pt-12 border-t border-[#E4E2DC] max-w-3xl">
          <p className="text-xs font-mono uppercase tracking-widest text-[#1D4ED8] mb-2">FAQ</p>
          <h2
            className="text-3xl tracking-tight text-[#111318] mb-6"
            style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
          >
            Common questions
          </h2>
          <div className="divide-y divide-[#E4E2DC] border-y border-[#E4E2DC]">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between text-left gap-4"
                  >
                    <span className="text-sm font-medium text-[#111318]">{item.q}</span>
                    <span className="font-mono text-sm text-[#525866]">{isOpen ? "−" : "+"}</span>
                  </button>
                  {isOpen && <p className="text-sm text-[#525866] mt-2 leading-relaxed">{item.a}</p>}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E4E2DC] py-8 text-xs text-[#525866]">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 flex flex-wrap items-center justify-between gap-4">
          <span className="font-medium text-[#111318]">ContentOS</span>
          <div className="flex flex-wrap gap-5">
            <Link href="/privacy" className="hover:text-[#111318]">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-[#111318]">
              Terms
            </Link>
            <Link href="/contact" className="hover:text-[#111318]">
              Contact
            </Link>
            <Link href="/login" className="hover:text-[#111318]">
              Log in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
