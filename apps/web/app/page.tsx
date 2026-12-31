import Link from "next/link";

const WORKFLOW_STEPS = [
  { step: "01", title: "Upload or paste YouTube URL", detail: "Direct S3 upload or supported YouTube link validated against your plan." },
  { step: "02", title: "AI Studio detects moments", detail: "Internal speech recognition scores hooks, pacing, and story completion." },
  { step: "03", title: "Auto Captions & Clip Editor", detail: "Word-by-word Hindi/English subtitles, 9:16 reframe, timeline layers, and Brand Kit." },
  { step: "04", title: "Export & plan in Calendar", detail: "720p/1080p FFmpeg render on dedicated EC2 workers with platform captions ready." },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F9F8F6] text-[#111318]">
      <header className="border-b border-[#E4E2DC] bg-[#F9F8F6]/95 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="font-semibold tracking-tight text-lg">
            ContentOS
          </Link>
          <nav className="hidden md:flex items-center gap-7 text-sm text-[#525866]">
            <Link href="#workflow" className="hover:text-[#111318]">Workflow</Link>
            <Link href="/dashboard/ai-studio" className="hover:text-[#111318]">AI Studio</Link>
            <Link href="/dashboard/editor" className="hover:text-[#111318]">Clip Editor</Link>
            <Link href="#plans" className="hover:text-[#111318]">Pricing</Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-medium text-[#111318] px-3 py-2">
              Log in
            </Link>
            <Link
              href="/signup"
              className="text-sm font-medium bg-[#1D4ED8] hover:bg-[#1E40AF] text-white px-4 py-2 rounded-md transition-colors"
            >
              Start Free
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-20 pb-24">
        <div className="max-w-3xl">
          <p className="text-xs font-mono uppercase tracking-widest text-[#1D4ED8] mb-4">
            Creator Production Workspace
          </p>
          <h1
            className="text-5xl md:text-6xl leading-[1.06] tracking-tight mb-6"
            style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
          >
            One video. Multiple content. One workspace.
          </h1>
          <p className="text-lg text-[#525866] leading-relaxed mb-8 max-w-2xl">
            Convert long-form podcasts, interviews, and YouTube videos into publish-ready shorts
            with AI clip selection, word-level Auto Captions, multi-layer timeline editing, and reusable Brand Kits.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/signup"
              className="bg-[#111318] hover:bg-[#232938] text-white text-sm font-medium px-5 py-3 rounded-md transition-colors"
            >
              Start Free Workspace
            </Link>
            <Link
              href="/dashboard/editor"
              className="border border-[#D4D1C9] bg-white hover:bg-[#F3F1EC] text-[#111318] text-sm font-medium px-5 py-3 rounded-md transition-colors"
            >
              Preview Dark Clip Editor
            </Link>
          </div>
        </div>

        <section id="workflow" className="mt-20 pt-12 border-t border-[#E4E2DC]">
          <h2 className="text-xs font-mono uppercase tracking-widest text-[#525866] mb-8">
            Core Video Pipeline
          </h2>
          <div className="grid md:grid-cols-4 gap-6">
            {WORKFLOW_STEPS.map((item) => (
              <div key={item.step} className="bg-white border border-[#E4E2DC] rounded-lg p-5">
                <span className="text-xs font-mono text-[#1D4ED8]">{item.step}</span>
                <h3 className="font-semibold text-base mt-2 mb-2">{item.title}</h3>
                <p className="text-sm text-[#525866] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="plans" className="mt-20 pt-12 border-t border-[#E4E2DC]">
          <h2 className="text-xs font-mono uppercase tracking-widest text-[#525866] mb-3">
            Plans Built Around Real Processing Limits
          </h2>
          <p className="text-sm text-[#525866] mb-8">
            India (INR via Razorpay) and International (USD via Stripe) billing supported from launch.
          </p>
          <div className="grid md:grid-cols-4 gap-5">
            {[
              { name: "Free", desc: "30 min/mo • 720p • 1 concurrent job", tag: "Try workflow" },
              { name: "Creator", desc: "180 min/mo • 1080p • Brand Studio", tag: "Solo creators" },
              { name: "Pro", desc: "600 min/mo • 4 concurrent jobs • 3 seats", tag: "Active channels" },
              { name: "Agency", desc: "2000 min/mo • 8 concurrent jobs • 15 seats", tag: "Teams & studios" },
            ].map((p) => (
              <div key={p.name} className="bg-white border border-[#E4E2DC] rounded-lg p-5 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-mono text-[#525866]">{p.tag}</span>
                  <h3 className="text-xl font-semibold mt-1">{p.name}</h3>
                  <p className="text-sm text-[#525866] mt-3">{p.desc}</p>
                </div>
                <Link
                  href="/signup"
                  className="mt-6 inline-block text-center text-sm font-medium border border-[#111318] py-2 rounded-md hover:bg-[#111318] hover:text-white transition-colors"
                >
                  Choose {p.name}
                </Link>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E4E2DC] py-8 text-xs text-[#525866]">
        <div className="max-w-6xl mx-auto px-6 flex flex-wrap items-center justify-between gap-4">
          <span>ContentOS</span>
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-[#111318]">Privacy</Link>
            <Link href="/terms" className="hover:text-[#111318]">Terms</Link>
            <Link href="/contact" className="hover:text-[#111318]">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
