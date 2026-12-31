"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "../../../lib/api";

const ASPECT_RATIOS = [
  { id: "9:16", label: "9:16 Reels" },
  { id: "1:1", label: "1:1 Square" },
  { id: "4:5", label: "4:5 Feed" },
  { id: "16:9", label: "16:9 Wide" },
] as const;

const CAPTION_LANGUAGES = ["English", "Hindi", "Hinglish"] as const;

const CAPTION_STYLES = [
  {
    id: "podcast_gold_glow",
    name: "Podcast Gold Glow",
    bg: "transparent",
    text: "#FFD54F",
    accent: "#FF9800",
    weight: 900,
    uppercase: true,
    shadow: "0 0 14px rgba(255,140,0,0.95), 0 2px 10px rgba(0,0,0,0.95)",
  },
  {
    id: "hormozi",
    name: "Hormozi Bold",
    bg: "transparent",
    text: "#FFFFFF",
    accent: "#FACC15",
    weight: 800,
    uppercase: true,
    shadow: "0 2px 10px rgba(0,0,0,0.95)",
  },
  {
    id: "viral_yellow",
    name: "Viral Yellow",
    bg: "rgba(0,0,0,0.75)",
    text: "#FEF08A",
    accent: "#FFFFFF",
    weight: 800,
    uppercase: true,
    shadow: "none",
  },
  {
    id: "clean_minimal",
    name: "Clean Minimal",
    bg: "rgba(17,19,24,0.72)",
    text: "#F3F4F6",
    accent: "#93C5FD",
    weight: 600,
    uppercase: false,
    shadow: "none",
  },
  {
    id: "neon_cyan",
    name: "Neon Cyan",
    bg: "rgba(0,0,0,0.65)",
    text: "#FFFFFF",
    accent: "#22D3EE",
    weight: 800,
    uppercase: true,
    shadow: "0 0 12px rgba(34,211,238,0.6)",
  },
  {
    id: "box_highlight",
    name: "Box Highlight",
    bg: "#1D4ED8",
    text: "#FFFFFF",
    accent: "#FDE047",
    weight: 700,
    uppercase: false,
    shadow: "none",
  },
  {
    id: "karaoke_pop",
    name: "Karaoke Pop",
    bg: "rgba(0,0,0,0.8)",
    text: "#E5E7EB",
    accent: "#4ADE80",
    weight: 800,
    uppercase: true,
    shadow: "none",
  },
  {
    id: "editorial_serif",
    name: "Editorial Serif",
    bg: "rgba(0,0,0,0.65)",
    text: "#FAF8F5",
    accent: "#F59E0B",
    weight: 600,
    uppercase: false,
    shadow: "none",
  },
  {
    id: "high_contrast",
    name: "High Contrast",
    bg: "#FFFFFF",
    text: "#111318",
    accent: "#1D4ED8",
    weight: 800,
    uppercase: true,
    shadow: "none",
  },
  {
    id: "creator_coral",
    name: "Creator Coral",
    bg: "rgba(0,0,0,0.7)",
    text: "#FFFFFF",
    accent: "#FB7185",
    weight: 800,
    uppercase: true,
    shadow: "none",
  },
  {
    id: "subtle_shadow",
    name: "Subtle Shadow",
    bg: "transparent",
    text: "#F9FAFB",
    accent: "#60A5FA",
    weight: 700,
    uppercase: false,
    shadow: "0 2px 6px rgba(0,0,0,0.9)",
  },
];

const SAMPLE_CAPTIONS: Record<(typeof CAPTION_LANGUAGES)[number], { pre: string; word: string; post: string }> = {
  English: { pre: "Turn one video into", word: "10 viral clips", post: "fast" },
  Hindi: { pre: "एक वीडियो से", word: "10 वायरल क्लिप्स", post: "तैयार करें" },
  Hinglish: { pre: "Ek video se", word: "10 viral clips", post: "ready karo" },
};

function ClipEditorInner() {
  const searchParams = useSearchParams();
  const jobIdParam = searchParams.get("jobId") || "";
  const clipIndexParam = searchParams.get("clipIndex") || "0";

  const [projects, setProjects] = useState<any[]>([]);
  const [brandKits, setBrandKits] = useState<any[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedBrandKitId, setSelectedBrandKitId] = useState("");

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [aspect, setAspect] = useState<(typeof ASPECT_RATIOS)[number]["id"]>("9:16");
  const [quality, setQuality] = useState<"1080p" | "720p">("1080p");
  const [focusX, setFocusX] = useState(50);
  const [focusY, setFocusY] = useState(50);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(45);

  const [captionLanguage, setCaptionLanguage] = useState<(typeof CAPTION_LANGUAGES)[number]>("English");
  const [captionStyleId, setCaptionStyleId] = useState("hormozi");
  const [captionMode, setCaptionMode] = useState<"word" | "sentence">("word");
  const [showLogo, setShowLogo] = useState(true);

  const [exporting, setExporting] = useState(false);
  const [exportJob, setExportJob] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      api.projects.list().catch(() => ({ projects: [] })),
      api.brandKits.list().catch(() => ({ brandKits: [] })),
    ]).then(([pRes, bRes]) => {
      const pList = pRes.projects || [];
      const bList = bRes.brandKits || [];
      setProjects(pList);
      setBrandKits(bList);
      if (pList.length > 0) setSelectedProjectId(pList[0]._id);
      const defKit = bList.find((k: any) => k.isDefault) || bList[0];
      if (defKit) setSelectedBrandKitId(defKit._id);
    });
  }, []);

  const activeKit = brandKits.find((k) => k._id === selectedBrandKitId) || null;
  const activeStyle = CAPTION_STYLES.find((s) => s.id === captionStyleId) || CAPTION_STYLES[0];
  const sampleText = SAMPLE_CAPTIONS[captionLanguage];

  async function handleExport() {
    if (!selectedProjectId) {
      setError("Please select or upload a video project first before exporting.");
      return;
    }
    setExporting(true);
    setError("");
    try {
      const res = await api.jobs.enqueue({
        projectId: selectedProjectId,
        type: "edit_clip",
        payload: {
          sourceJobId: jobIdParam || null,
          clipIndex: Number(clipIndexParam),
          trimStart,
          trimEnd,
          aspectRatio: aspect,
          quality,
          focusPoint: { x: focusX, y: focusY },
          captions: {
            enabled: true,
            language: captionLanguage,
            style: captionStyleId,
            mode: captionMode,
          },
          brandKitId: selectedBrandKitId || null,
          logoEnabled: showLogo,
        },
        idempotencyKey: `edit_${selectedProjectId}_${Date.now()}`,
      });
      setExportJob(res.job);
    } catch (err: any) {
      setError(err.message || "Unable to export right now. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-[#0D0F14] text-[#F3F4F6]">
      {/* Simple Top Bar */}
      <header className="px-5 py-3 border-b border-[#232938] bg-[#141821] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="text-sm font-semibold text-white">Video Editor</h1>
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="bg-[#0D0F14] border border-[#232938] text-xs rounded px-2.5 py-1.5 max-w-[200px] text-white"
          >
            {!projects.length && <option value="">Select Video Project</option>}
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.title}
              </option>
            ))}
          </select>
          <span className="text-xs font-mono text-[#8F98AD] px-2 py-0.5 rounded bg-[#1E2433]">
            {Math.max(1, trimEnd - trimStart).toFixed(1)}s
          </span>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={quality}
            onChange={(e) => setQuality(e.target.value as "1080p" | "720p")}
            className="bg-[#0D0F14] border border-[#232938] text-xs rounded px-2.5 py-1.5 text-white"
          >
            <option value="1080p">1080p HD</option>
            <option value="720p">720p</option>
          </select>
          <button
            onClick={handleExport}
            disabled={exporting}
            className="bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white cos-keep-white text-xs font-medium px-4 py-1.5 rounded-md"
          >
            {exporting ? "Exporting..." : "Export Clip"}
          </button>
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Left Simple 3-Step Controls */}
        <section className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#232938] bg-[#11141C] p-5 overflow-y-auto space-y-5">
          {/* 3-Step Tabs */}
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#0D0F14] border border-[#232938] text-xs">
            {[
              { id: 1 as const, label: "1. Trim & Size" },
              { id: 2 as const, label: "2. Captions" },
              { id: 3 as const, label: "3. Brand" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStep(tab.id)}
                className={`py-2 rounded-md font-medium transition-colors ${
                  step === tab.id ? "bg-[#1D4ED8] text-white cos-keep-white" : "text-[#8F98AD] hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h3 className="text-xs font-mono uppercase tracking-wider text-[#8F98AD] mb-2">Video Shape</h3>
                <div className="grid grid-cols-2 gap-2">
                  {ASPECT_RATIOS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setAspect(r.id)}
                      className={`py-2.5 text-xs font-medium rounded-md border ${
                        aspect === r.id
                          ? "border-[#1D4ED8] bg-[#1D4ED8]/20 text-white"
                          : "border-[#232938] bg-[#141821] text-[#8F98AD]"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#8F98AD] mb-1">Start Time (sec)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={trimStart}
                    onChange={(e) => setTrimStart(Math.max(0, Number(e.target.value)))}
                    className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#8F98AD] mb-1">End Time (sec)</label>
                  <input
                    type="number"
                    min={1}
                    step="0.5"
                    value={trimEnd}
                    onChange={(e) => setTrimEnd(Math.max(trimStart + 1, Number(e.target.value)))}
                    className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-[#232938]">
                <h3 className="text-xs font-mono uppercase tracking-wider text-[#8F98AD]">Center Speaker (Focus)</h3>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#8F98AD]">Left ↔ Right</span>
                    <span className="font-mono text-white">{focusX}%</span>
                  </div>
                  <input type="range" min={0} max={100} value={focusX} onChange={(e) => setFocusX(Number(e.target.value))} className="w-full accent-[#1D4ED8]" />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#8F98AD]">Top ↕ Bottom</span>
                    <span className="font-mono text-white">{focusY}%</span>
                  </div>
                  <input type="range" min={0} max={100} value={focusY} onChange={(e) => setFocusY(Number(e.target.value))} className="w-full accent-[#1D4ED8]" />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h3 className="text-xs font-mono uppercase tracking-wider text-[#8F98AD] mb-2">Caption Language</h3>
                <div className="grid grid-cols-3 gap-2">
                  {CAPTION_LANGUAGES.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setCaptionLanguage(lang)}
                      className={`py-2 text-xs font-medium rounded-md border ${
                        captionLanguage === lang
                          ? "border-[#1D4ED8] bg-[#1D4ED8]/20 text-white"
                          : "border-[#232938] bg-[#141821] text-[#8F98AD]"
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-mono uppercase tracking-wider text-[#8F98AD] mb-2">Caption Animation</h3>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCaptionMode("word")}
                    className={`py-2 text-xs rounded-md border ${
                      captionMode === "word" ? "border-[#1D4ED8] bg-[#1D4ED8]/20 text-white" : "border-[#232938] text-[#8F98AD]"
                    }`}
                  >
                    Word-by-Word Pop
                  </button>
                  <button
                    type="button"
                    onClick={() => setCaptionMode("sentence")}
                    className={`py-2 text-xs rounded-md border ${
                      captionMode === "sentence" ? "border-[#1D4ED8] bg-[#1D4ED8]/20 text-white" : "border-[#232938] text-[#8F98AD]"
                    }`}
                  >
                    Full Sentence
                  </button>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-mono uppercase tracking-wider text-[#8F98AD] mb-2">
                  Caption Style Presets ({CAPTION_STYLES.length})
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {CAPTION_STYLES.map((style) => (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => setCaptionStyleId(style.id)}
                      className={`p-2.5 rounded-lg border text-left transition-colors ${
                        captionStyleId === style.id
                          ? "border-[#1D4ED8] bg-[#1D4ED8]/15"
                          : "border-[#232938] bg-[#141821] hover:border-[#374151]"
                      }`}
                    >
                      <span
                        className="inline-block text-[11px] px-1.5 py-0.5 rounded"
                        style={{
                          backgroundColor: style.bg,
                          color: style.text,
                          fontWeight: style.weight,
                          textTransform: style.uppercase ? "uppercase" : "none",
                        }}
                      >
                        Abc <span style={{ color: style.accent }}>Pop</span>
                      </span>
                      <p className="text-[11px] text-[#C5CCD9] mt-1.5">{style.name}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h3 className="text-xs font-mono uppercase tracking-wider text-[#8F98AD] mb-2">Channel Brand Kit</h3>
                <select
                  value={selectedBrandKitId}
                  onChange={(e) => setSelectedBrandKitId(e.target.value)}
                  className="w-full bg-[#0D0F14] border border-[#232938] text-sm rounded-md px-3 py-2 text-white"
                >
                  <option value="">No Brand Kit</option>
                  {brandKits.map((k) => (
                    <option key={k._id} value={k._id}>
                      {k.brandName}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center justify-between text-xs text-[#C5CCD9] p-3 rounded-lg bg-[#141821] border border-[#232938]">
                <span>Show Brand Logo on Clip</span>
                <input type="checkbox" checked={showLogo} onChange={(e) => setShowLogo(e.target.checked)} />
              </label>

              <p className="text-xs text-[#8F98AD]">
                Paid exports are always 100% watermark-free. Your custom Brand Kit logo only appears when turned on above.
              </p>
            </div>
          )}

          {error && <div className="text-xs text-red-300 bg-red-950/50 border border-red-800/60 rounded p-3">{error}</div>}
          {exportJob && (
            <div className="text-xs font-mono text-[#93C5FD] bg-[#1D4ED8]/15 border border-[#1D4ED8]/40 rounded p-3">
              Export queued ({exportJob.status}) — your finished video will appear in My Clips.
            </div>
          )}
        </section>

        {/* Right Live Preview Stage */}
        <section className="lg:col-span-7 flex flex-col items-center justify-center p-6 bg-[#0A0C10]">
          <div
            className="relative bg-[#161B26] border border-[#2A3142] rounded-xl flex items-center justify-center overflow-hidden shadow-xl"
            style={{
              aspectRatio: aspect.replace(":", " / "),
              height: aspect === "16:9" ? "260px" : "420px",
            }}
          >
            {showLogo && (
              <div
                className="absolute top-3 right-3 text-[10px] font-mono px-2 py-1 rounded border border-white/15 text-white cos-keep-white"
                style={{ backgroundColor: activeKit?.primaryColor || "rgba(0,0,0,0.65)" }}
              >
                {activeKit?.brandName || "YOUR LOGO"}
              </div>
            )}

            <div className="text-center px-4 space-y-1">
              <p className="text-xs font-mono text-[#8F98AD]">
                {aspect} · {quality} · {captionLanguage}
              </p>
              <p className="text-[11px] font-mono text-[#6B7280]">
                Trim {trimStart}s–{trimEnd}s · Focus {focusX}%, {focusY}%
              </p>
            </div>

            {/* Live Styled Caption Preview */}
            <div className="absolute bottom-7 inset-x-4 text-center">
              <span
                className="inline-block px-3 py-1.5 rounded-md text-sm leading-snug"
                style={{
                  backgroundColor: activeStyle.bg,
                  color: activeStyle.text,
                  fontWeight: activeStyle.weight,
                  textTransform: activeStyle.uppercase ? "uppercase" : "none",
                  textShadow: activeStyle.shadow,
                  fontFamily:
                    activeStyle.id === "editorial_serif"
                      ? '"Instrument Serif", Georgia, serif'
                      : "inherit",
                }}
              >
                {captionMode === "word" ? (
                  <>
                    {sampleText.pre}{" "}
                    <span style={{ color: activeStyle.accent }}>{sampleText.word}</span>{" "}
                    {sampleText.post}
                  </>
                ) : (
                  `${sampleText.pre} ${sampleText.word} ${sampleText.post}.`
                )}
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function ClipEditorPage() {
  return (
    <Suspense fallback={<main className="p-8 bg-[#0D0F14] flex-1 text-xs font-mono text-[#8F98AD]">Loading Video Editor...</main>}>
      <ClipEditorInner />
    </Suspense>
  );
}
