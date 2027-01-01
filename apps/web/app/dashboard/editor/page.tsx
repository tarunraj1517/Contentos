"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "../../../lib/api";

const ASPECT_RATIOS = [
  { id: "9:16", label: "9:16", sub: "Reels / Shorts" },
  { id: "4:5", label: "4:5", sub: "IG Feed" },
  { id: "1:1", label: "1:1", sub: "Square" },
  { id: "16:9", label: "16:9", sub: "YouTube" },
] as const;

const CAPTION_LANGUAGES = ["English", "Hindi", "Hinglish"] as const;
const CAPTION_POSITIONS = ["top", "middle", "bottom"] as const;
const CAPTION_SIZES = ["small", "medium", "large"] as const;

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
    twoTier: true,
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
    twoTier: false,
  },
  {
    id: "viral_yellow",
    name: "Viral Yellow",
    bg: "rgba(0,0,0,0.78)",
    text: "#FEF08A",
    accent: "#FFFFFF",
    weight: 800,
    uppercase: true,
    shadow: "none",
    twoTier: false,
  },
  {
    id: "clean_minimal",
    name: "Clean Minimal",
    bg: "rgba(17,19,24,0.74)",
    text: "#F3F4F6",
    accent: "#93C5FD",
    weight: 600,
    uppercase: false,
    shadow: "none",
    twoTier: false,
  },
  {
    id: "neon_cyan",
    name: "Neon Cyan",
    bg: "rgba(0,0,0,0.68)",
    text: "#FFFFFF",
    accent: "#22D3EE",
    weight: 800,
    uppercase: true,
    shadow: "0 0 12px rgba(34,211,238,0.65)",
    twoTier: false,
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
    twoTier: false,
  },
  {
    id: "karaoke_pop",
    name: "Karaoke Pop",
    bg: "rgba(0,0,0,0.82)",
    text: "#E5E7EB",
    accent: "#4ADE80",
    weight: 800,
    uppercase: true,
    shadow: "none",
    twoTier: false,
  },
  {
    id: "editorial_serif",
    name: "Editorial Serif",
    bg: "rgba(0,0,0,0.68)",
    text: "#FAF8F5",
    accent: "#F59E0B",
    weight: 600,
    uppercase: false,
    shadow: "none",
    twoTier: false,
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
    twoTier: false,
  },
  {
    id: "creator_coral",
    name: "Creator Coral",
    bg: "rgba(0,0,0,0.72)",
    text: "#FFFFFF",
    accent: "#FB7185",
    weight: 800,
    uppercase: true,
    shadow: "none",
    twoTier: false,
  },
  {
    id: "subtle_shadow",
    name: "Subtle Shadow",
    bg: "transparent",
    text: "#F9FAFB",
    accent: "#60A5FA",
    weight: 700,
    uppercase: false,
    shadow: "0 2px 6px rgba(0,0,0,0.92)",
    twoTier: false,
  },
] as const;

const THEME_PACKS = [
  {
    id: "podcast_gold",
    name: "Podcast Gold",
    desc: "Amber glow + dark cinema + BGM",
    style: "podcast_gold_glow",
    cinemaLook: true,
    ambientBgm: true,
    punchlineOutro: true,
    autoCutPauses: true,
  },
  {
    id: "magazine_editorial",
    name: "Magazine Editorial",
    desc: "Clean serif + sharp pacing cuts",
    style: "editorial_serif",
    cinemaLook: false,
    ambientBgm: false,
    punchlineOutro: false,
    autoCutPauses: true,
  },
  {
    id: "comic_burst",
    name: "Comic Burst Pop",
    desc: "Hormozi bold + punchline zoom",
    style: "hormozi",
    cinemaLook: false,
    ambientBgm: true,
    punchlineOutro: true,
    autoCutPauses: true,
  },
  {
    id: "dark_cinema",
    name: "Dark Cinema",
    desc: "Neon cyan + moody dark grade",
    style: "neon_cyan",
    cinemaLook: true,
    ambientBgm: true,
    punchlineOutro: true,
    autoCutPauses: true,
  },
] as const;

const DEFAULT_CAPTIONS: Record<(typeof CAPTION_LANGUAGES)[number], { top: string; main: string }> = {
  Hinglish: { top: "EK VIDEO SE", main: "10 VIRAL CLIPS" },
  English: { top: "TURN ONE VIDEO", main: "INTO 10 CLIPS" },
  Hindi: { top: "एक वीडियो से", main: "10 वायरल क्लिप्स" },
};

const WAVE_BARS = [
  24, 34, 58, 72, 84, 66, 38, 22, 20, 48, 76, 88, 62, 54, 80, 92,
  74, 44, 26, 20, 52, 82, 78, 64, 50, 70, 86, 60, 42, 68, 76, 52,
  30, 58, 84, 72, 48, 36, 22, 34,
];

function formatSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

type TabId = "captions" | "trim" | "look" | "brand";

function ClipEditorInner() {
  const searchParams = useSearchParams();
  const jobIdParam = searchParams.get("jobId") || "";
  const clipIndexParam = searchParams.get("clipIndex") || "0";

  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [projects, setProjects] = useState<any[]>([]);
  const [clips, setClips] = useState<any[]>([]);
  const [brandKits, setBrandKits] = useState<any[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedClipKey, setSelectedClipKey] = useState(jobIdParam ? `${jobIdParam}:${clipIndexParam}` : "");
  const [selectedBrandKitId, setSelectedBrandKitId] = useState("");
  const [previewVideoUrl, setPreviewVideoUrl] = useState<string>("");

  const [activeTab, setActiveTab] = useState<TabId>("captions");
  const [aspect, setAspect] = useState<(typeof ASPECT_RATIOS)[number]["id"]>("9:16");
  const [quality, setQuality] = useState<"1080p" | "720p">("1080p");

  const [duration, setDuration] = useState(30);
  const [playhead, setPlayhead] = useState(4);
  const [isPlaying, setIsPlaying] = useState(false);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(28);
  const [focusX, setFocusX] = useState(50);
  const [focusY, setFocusY] = useState(50);
  const [smartFaceTrack, setSmartFaceTrack] = useState(true);

  const [captionLanguage, setCaptionLanguage] = useState<(typeof CAPTION_LANGUAGES)[number]>("Hinglish");
  const [captionPosition, setCaptionPosition] = useState<(typeof CAPTION_POSITIONS)[number]>("bottom");
  const [captionSize, setCaptionSize] = useState<(typeof CAPTION_SIZES)[number]>("medium");
  const [captionStyleId, setCaptionStyleId] = useState<string>("podcast_gold_glow");
  const [captionMode, setCaptionMode] = useState<"word" | "sentence">("word");
  const [captionTopText, setCaptionTopText] = useState(DEFAULT_CAPTIONS.Hinglish.top);
  const [captionMainText, setCaptionMainText] = useState(DEFAULT_CAPTIONS.Hinglish.main);

  const [cinemaLook, setCinemaLook] = useState(true);
  const [ambientBgm, setAmbientBgm] = useState(false);
  const [punchlineOutro, setPunchlineOutro] = useState(true);
  const [autoCutPauses, setAutoCutPauses] = useState(true);
  const [activeThemePack, setActiveThemePack] = useState<string>("podcast_gold");

  const [showLogo, setShowLogo] = useState(false);

  const [exporting, setExporting] = useState(false);
  const [exportJob, setExportJob] = useState<any>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    Promise.all([
      api.projects.list().catch(() => ({ projects: [] })),
      api.clips.list().catch(() => ({ clips: [] })),
      api.brandKits.list().catch(() => ({ brandKits: [] })),
    ]).then(([pRes, cRes, bRes]) => {
      const pList = pRes.projects || [];
      const cList = cRes.clips || [];
      const bList = bRes.brandKits || [];
      setProjects(pList);
      setClips(cList);
      setBrandKits(bList);

      if (jobIdParam) {
        const matched = cList.find(
          (c: any) => String(c.jobId) === String(jobIdParam) && String(c.clipIndex) === String(clipIndexParam)
        );
        if (matched?.projectId) setSelectedProjectId(String(matched.projectId));
        else if (pList.length > 0) setSelectedProjectId(pList[0]._id);
      } else {
        if (pList.length > 0) setSelectedProjectId(pList[0]._id);
        if (cList.length > 0) setSelectedClipKey(`${cList[0].jobId}:${cList[0].clipIndex}`);
      }

      const defKit = bList.find((k: any) => k.isDefault) || bList[0];
      if (defKit) setSelectedBrandKitId(defKit._id);
    });
  }, [jobIdParam, clipIndexParam]);

  // Fetch playable preview URL when a clip is selected
  useEffect(() => {
    if (!selectedClipKey) {
      setPreviewVideoUrl("");
      return;
    }
    const [jId, cIdx] = selectedClipKey.split(":");
    if (!jId) return;
    let active = true;
    api.clips
      .downloadUrl(jId, Number(cIdx || 0))
      .then((res) => {
        if (active && res?.downloadUrl) setPreviewVideoUrl(res.downloadUrl);
      })
      .catch(() => {
        if (active) setPreviewVideoUrl("");
      });
    return () => {
      active = false;
    };
  }, [selectedClipKey]);

  // Simulated playhead when previewing without an active video file
  useEffect(() => {
    if (previewVideoUrl || !isPlaying) return;
    const id = window.setInterval(() => {
      setPlayhead((prev) => {
        const next = prev + 0.25;
        return next >= trimEnd ? trimStart : next;
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [isPlaying, previewVideoUrl, trimStart, trimEnd]);

  // Poll export job status (uses custom jobId, not MongoDB _id)
  useEffect(() => {
    const pollId = exportJob?.jobId;
    if (!pollId) return;
    if (exportJob.status === "completed" || exportJob.status === "failed") return;
    const id = window.setInterval(async () => {
      try {
        const res = await api.jobs.get(pollId);
        if (res?.job) {
          setExportJob(res.job);
          if (res.job.status === "failed") {
            setError(res.job.userError || res.job.lastError || "Export could not finish. Please try again.");
          }
        }
      } catch {
        // ignore transient poll error
      }
    }, 3000);
    return () => window.clearInterval(id);
  }, [exportJob?.jobId, exportJob?.status]);

  const activeKit = brandKits.find((k) => k._id === selectedBrandKitId) || null;
  const activeStyle = CAPTION_STYLES.find((s) => s.id === captionStyleId) || CAPTION_STYLES[0];
  const selectedClip = useMemo(() => {
    if (!selectedClipKey) return null;
    const [jId, cIdx] = selectedClipKey.split(":");
    return clips.find((c) => String(c.jobId) === jId && String(c.clipIndex) === cIdx) || null;
  }, [clips, selectedClipKey]);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2400);
  }

  function handleLanguageSwitch(lang: (typeof CAPTION_LANGUAGES)[number]) {
    setCaptionLanguage(lang);
    setCaptionTopText(DEFAULT_CAPTIONS[lang].top);
    setCaptionMainText(DEFAULT_CAPTIONS[lang].main);
  }

  function applyThemePack(pack: (typeof THEME_PACKS)[number]) {
    setActiveThemePack(pack.id);
    setCaptionStyleId(pack.style);
    setCinemaLook(pack.cinemaLook);
    setAmbientBgm(pack.ambientBgm);
    setPunchlineOutro(pack.punchlineOutro);
    setAutoCutPauses(pack.autoCutPauses);
    showToast(`Applied ${pack.name}`);
  }

  function togglePlay() {
    if (videoRef.current && previewVideoUrl) {
      if (videoRef.current.paused) {
        if (videoRef.current.currentTime < trimStart || videoRef.current.currentTime >= trimEnd) {
          videoRef.current.currentTime = trimStart;
        }
        videoRef.current.play().catch(() => {});
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }
    setIsPlaying((p) => !p);
  }

  function seekTo(sec: number) {
    const clamped = Math.max(0, Math.min(duration, sec));
    setPlayhead(clamped);
    if (videoRef.current && previewVideoUrl) {
      videoRef.current.currentTime = clamped;
    }
  }

  function handleReset() {
    setAspect("9:16");
    setTrimStart(0);
    setTrimEnd(Math.max(5, Math.floor(duration)));
    setFocusX(50);
    setFocusY(50);
    setCaptionLanguage("Hinglish");
    setCaptionPosition("bottom");
    setCaptionSize("medium");
    setCaptionStyleId("podcast_gold_glow");
    setCaptionTopText(DEFAULT_CAPTIONS.Hinglish.top);
    setCaptionMainText(DEFAULT_CAPTIONS.Hinglish.main);
    setCinemaLook(true);
    setAmbientBgm(false);
    setPunchlineOutro(true);
    setAutoCutPauses(true);
    setShowLogo(false);
    showToast("Editor reset to defaults");
  }

  async function handleExport() {
    const projectIdToUse = selectedClip?.projectId || selectedProjectId;
    if (!projectIdToUse) {
      setError("Please select a video project or clip first before exporting.");
      return;
    }
    setExporting(true);
    setError("");
    try {
      const [clipJobId, clipIdx] = selectedClipKey ? selectedClipKey.split(":") : [jobIdParam, clipIndexParam];
      const res = await api.jobs.enqueue({
        projectId: String(projectIdToUse),
        type: "edit_clip",
        payload: {
          sourceJobId: clipJobId || null,
          clipIndex: Number(clipIdx || 0),
          sourceKey: selectedClip?.sourceKey || "",
          s3Key: selectedClip?.s3Key || "",
          clipTitle: selectedClip?.title || "",
          startSec: trimStart,
          endSec: trimEnd,
          trimStart,
          trimEnd,
          aspectRatio: aspect,
          quality,
          focusPoint: { x: focusX, y: focusY },
          smartFaceTrack,
          cinemaLook,
          ambientBgm,
          punchlineOutro,
          autoCutPauses,
          captions: {
            enabled: true,
            language: captionLanguage.toLowerCase(),
            style: captionStyleId,
            position: captionPosition,
            size: captionSize,
            mode: captionMode,
          },
          brandKitId: selectedBrandKitId || null,
          logoEnabled: showLogo,
        },
        idempotencyKey: `edit_${projectIdToUse}_${Date.now()}`,
      });
      setExportJob(res.job);
      showToast("Export queued! Rendering your clip...");
    } catch (err: any) {
      setError(err.message || "Unable to export right now. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  const captionPosClass =
    captionPosition === "top" ? "top-8" : captionPosition === "middle" ? "top-1/2 -translate-y-1/2" : "bottom-12";
  const captionFontSize =
    captionSize === "small" ? "text-xs" : captionSize === "large" ? "text-lg" : "text-sm";
  const trimDuration = Math.max(1, trimEnd - trimStart);
  const startPct = (trimStart / Math.max(1, duration)) * 100;
  const endPct = (trimEnd / Math.max(1, duration)) * 100;
  const playPct = (playhead / Math.max(1, duration)) * 100;

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-[#0B0D13] text-[#F3F4F6]">
      {/* Compact CapCut-Style Top Bar */}
      <header className="sticky top-0 z-20 px-4 py-3 border-b border-[#1E2433] bg-[#0F121A]/95 backdrop-blur flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#1D4ED8] text-white cos-keep-white font-bold text-xs flex items-center justify-center shrink-0">
            CO
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-white truncate">
              {selectedClip?.title || "Video Editor"}
            </h1>
            <p className="text-[11px] text-[#8F98AD] truncate">
              {aspect} · {activeStyle.name} · {captionLanguage}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {clips.length > 0 ? (
            <select
              value={selectedClipKey}
              onChange={(e) => {
                setSelectedClipKey(e.target.value);
                const [jId, cIdx] = e.target.value.split(":");
                const found = clips.find((c) => String(c.jobId) === jId && String(c.clipIndex) === cIdx);
                if (found?.projectId) setSelectedProjectId(String(found.projectId));
              }}
              className="bg-[#141824] border border-[#252C3F] text-xs rounded-lg px-2.5 py-1.5 max-w-[170px] text-white"
            >
              <option value="">Demo Preview</option>
              {clips.map((c) => (
                <option key={`${c.jobId}:${c.clipIndex}`} value={`${c.jobId}:${c.clipIndex}`}>
                  {c.title || `Clip #${Number(c.clipIndex) + 1}`}
                </option>
              ))}
            </select>
          ) : (
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="bg-[#141824] border border-[#252C3F] text-xs rounded-lg px-2.5 py-1.5 max-w-[170px] text-white"
            >
              {!projects.length && <option value="">Select Project</option>}
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.title}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-1.5 rounded-lg border border-[#252C3F] bg-[#141824] hover:bg-[#1B2131] text-xs text-[#C5CCD9]"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="px-4 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] disabled:opacity-60 text-white cos-keep-white text-xs font-semibold shadow-sm"
          >
            {exporting ? "Exporting..." : `Export ${quality}`}
          </button>
        </div>
      </header>

      {/* Main Centered Studio Stage */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-4 space-y-4">
        {/* Stage Card: Preview + Waveform Timeline */}
        <section className="rounded-2xl border border-[#1E2433] bg-[#10131C] p-4 space-y-4">
          {/* Top Info + Aspect Ratio Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono text-[#8F98AD]">
              Clip: {formatSec(trimStart)} → {formatSec(trimEnd)} ({trimDuration.toFixed(0)}s)
            </span>
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0B0D13] border border-[#1E2433]">
              {ASPECT_RATIOS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setAspect(r.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                    aspect === r.id
                      ? "bg-[#1D4ED8] text-white cos-keep-white"
                      : "text-[#8F98AD] hover:text-white"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Video / Preview Frame */}
          <div className="flex justify-center">
            <div
              className="relative rounded-2xl overflow-hidden border border-[#283044] bg-black shadow-2xl transition-all"
              style={{
                aspectRatio: aspect.replace(":", " / "),
                height: aspect === "16:9" ? "240px" : aspect === "1:1" ? "320px" : "390px",
                maxWidth: "100%",
              }}
            >
              {previewVideoUrl ? (
                <video
                  ref={videoRef}
                  src={`${previewVideoUrl}#t=0.1`}
                  playsInline
                  preload="metadata"
                  onLoadedMetadata={(e) => {
                    const dur = Math.max(5, Math.floor(e.currentTarget.duration || 30));
                    setDuration(dur);
                    setTrimStart(0);
                    setTrimEnd(dur);
                  }}
                  onTimeUpdate={(e) => {
                    const cur = e.currentTarget.currentTime;
                    setPlayhead(cur);
                    if (cur >= trimEnd) {
                      e.currentTarget.currentTime = trimStart;
                    }
                  }}
                  onEnded={() => setIsPlaying(false)}
                  className="w-full h-full object-cover"
                  style={{
                    objectPosition: `${focusX}% ${focusY}%`,
                    filter: cinemaLook ? "contrast(1.12) saturate(0.92) brightness(0.92)" : "none",
                  }}
                />
              ) : (
                <img
                  src="/studio-preview.jpg"
                  alt="Clip preview"
                  className="w-full h-full object-cover"
                  style={{
                    objectPosition: `${focusX}% ${focusY}%`,
                    filter: cinemaLook ? "contrast(1.12) saturate(0.92) brightness(0.92)" : "none",
                  }}
                />
              )}

              {/* Subtle bottom cinema gradient */}
              {cinemaLook && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
              )}

              {/* Brand Kit Logo */}
              {showLogo && (
                <div
                  className="absolute top-3 right-3 text-[10px] font-mono px-2 py-0.5 rounded border border-white/20 text-white cos-keep-white"
                  style={{ backgroundColor: activeKit?.primaryColor || "rgba(0,0,0,0.65)" }}
                >
                  {activeKit?.brandName || "YOUR BRAND"}
                </div>
              )}

              {/* Live Styled Caption Overlay */}
              <div className={`pointer-events-none absolute inset-x-3 text-center ${captionPosClass}`}>
                {activeStyle.twoTier ? (
                  <div className="inline-flex flex-col items-center leading-tight">
                    <span
                      className="text-[11px] italic tracking-wider font-bold uppercase"
                      style={{
                        color: "#FFD54F",
                        textShadow: "0 0 10px rgba(255,140,0,0.9), 0 2px 6px rgba(0,0,0,0.95)",
                      }}
                    >
                      {captionTopText}
                    </span>
                    <span
                      className={`${captionFontSize} font-black tracking-wide uppercase`}
                      style={{
                        color: "#FFD54F",
                        textShadow: activeStyle.shadow,
                      }}
                    >
                      {captionMainText}
                    </span>
                  </div>
                ) : (
                  <span
                    className={`inline-block px-2.5 py-1 rounded-md leading-snug ${captionFontSize}`}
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
                    {captionTopText}{" "}
                    <span style={{ color: activeStyle.accent }}>{captionMainText}</span>
                  </span>
                )}
              </div>

              {/* Bottom Controls Overlay */}
              <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="w-7 h-7 rounded-full bg-[#F59E0B] hover:bg-[#D97706] text-black flex items-center justify-center text-xs font-bold shadow"
                  aria-label={isPlaying ? "Pause preview" : "Play preview"}
                >
                  {isPlaying ? "❚❚" : "▶"}
                </button>
                <span className="text-[11px] font-mono text-white/90 bg-black/60 px-2 py-0.5 rounded">
                  {formatSec(playhead)} / {formatSec(duration)}
                </span>
              </div>
            </div>
          </div>

          {/* Visual Waveform Trim Timeline */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#8F98AD]">
              <span>START {formatSec(trimStart)}</span>
              <span className="text-[#60A5FA]">Playhead: {formatSec(playhead)}</span>
              <span>END {formatSec(trimEnd)}</span>
            </div>

            <div
              role="slider"
              aria-label="Clip waveform timeline"
              aria-valuemin={0}
              aria-valuemax={duration}
              aria-valuenow={Math.round(playhead)}
              tabIndex={0}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                seekTo(ratio * duration);
              }}
              className="relative h-12 rounded-xl bg-[#0B0D13] border border-[#1E2433] overflow-hidden cursor-pointer flex items-center justify-between px-2 gap-1"
            >
              {/* Active Trim Window Highlight */}
              <div
                className="pointer-events-none absolute top-0 bottom-0 bg-[#1D4ED8]/20 border-x-2 border-[#3B82F6]"
                style={{ left: `${startPct}%`, width: `${Math.max(4, endPct - startPct)}%` }}
              />
              {/* Playhead Needle */}
              <div
                className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow"
                style={{ left: `${playPct}%` }}
              />
              {/* Waveform Bars */}
              {WAVE_BARS.map((h, i) => {
                const barPct = (i / WAVE_BARS.length) * 100;
                const inside = barPct >= startPct && barPct <= endPct;
                return (
                  <div
                    key={i}
                    className={`flex-1 rounded-full transition-colors ${
                      inside ? "bg-[#60A5FA]/70" : "bg-[#2A3246]"
                    }`}
                    style={{ height: `${Math.max(16, Math.round(h * 0.65))}%` }}
                  />
                );
              })}
            </div>
          </div>
        </section>

        {/* 4-Tab CapCut Bottom Dock */}
        <section className="rounded-2xl border border-[#1E2433] bg-[#10131C] overflow-hidden">
          <div className="grid grid-cols-4 gap-1 p-1.5 border-b border-[#1E2433] bg-[#0D1017]">
            {[
              { id: "captions" as TabId, label: "Aa Captions" },
              { id: "trim" as TabId, label: "Trim & Crop" },
              { id: "look" as TabId, label: "Look & Audio" },
              { id: "brand" as TabId, label: "Brand" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-2.5 px-2 rounded-xl text-xs font-medium transition-colors ${
                  activeTab === tab.id
                    ? "bg-[#1D4ED8] text-white cos-keep-white shadow-sm"
                    : "text-[#8F98AD] hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-4 space-y-5">
            {/* TAB 1: CAPTIONS */}
            {activeTab === "captions" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <p className="text-[11px] font-mono uppercase text-[#8F98AD] mb-1.5">Language</p>
                    <div className="grid grid-cols-3 gap-1">
                      {CAPTION_LANGUAGES.map((lang) => (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => handleLanguageSwitch(lang)}
                          className={`py-1.5 rounded-lg text-xs font-medium border ${
                            captionLanguage === lang
                              ? "border-[#1D4ED8] bg-[#1D4ED8]/20 text-white"
                              : "border-[#252C3F] bg-[#141824] text-[#8F98AD]"
                          }`}
                        >
                          {lang}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-mono uppercase text-[#8F98AD] mb-1.5">Position</p>
                    <div className="grid grid-cols-3 gap-1">
                      {CAPTION_POSITIONS.map((pos) => (
                        <button
                          key={pos}
                          type="button"
                          onClick={() => setCaptionPosition(pos)}
                          className={`py-1.5 rounded-lg text-xs capitalize font-medium border ${
                            captionPosition === pos
                              ? "border-[#1D4ED8] bg-[#1D4ED8]/20 text-white"
                              : "border-[#252C3F] bg-[#141824] text-[#8F98AD]"
                          }`}
                        >
                          {pos}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-mono uppercase text-[#8F98AD] mb-1.5">Size</p>
                    <div className="grid grid-cols-3 gap-1">
                      {CAPTION_SIZES.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setCaptionSize(sz)}
                          className={`py-1.5 rounded-lg text-xs capitalize font-medium border ${
                            captionSize === sz
                              ? "border-[#1D4ED8] bg-[#1D4ED8]/20 text-white"
                              : "border-[#252C3F] bg-[#141824] text-[#8F98AD]"
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Live Caption Text Preview Editor */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#0B0D13] border border-[#1E2433]">
                  <div>
                    <label className="block text-[11px] text-[#8F98AD] mb-1">Line 1 (Preview Text)</label>
                    <input
                      type="text"
                      value={captionTopText}
                      onChange={(e) => setCaptionTopText(e.target.value)}
                      className="w-full bg-[#141824] border border-[#252C3F] rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#8F98AD] mb-1">Highlight Line (Preview Text)</label>
                    <input
                      type="text"
                      value={captionMainText}
                      onChange={(e) => setCaptionMainText(e.target.value)}
                      className="w-full bg-[#141824] border border-[#252C3F] rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                </div>

                {/* 11 Style Presets Grid */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[11px] font-mono uppercase text-[#8F98AD]">
                      Caption Styles ({CAPTION_STYLES.length})
                    </p>
                    <div className="inline-flex gap-1 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setCaptionMode("word")}
                        className={`px-2 py-0.5 rounded ${
                          captionMode === "word" ? "bg-[#1D4ED8] text-white cos-keep-white" : "text-[#8F98AD]"
                        }`}
                      >
                        Word Pop
                      </button>
                      <button
                        type="button"
                        onClick={() => setCaptionMode("sentence")}
                        className={`px-2 py-0.5 rounded ${
                          captionMode === "sentence" ? "bg-[#1D4ED8] text-white cos-keep-white" : "text-[#8F98AD]"
                        }`}
                      >
                        Sentence
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {CAPTION_STYLES.map((style) => (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => setCaptionStyleId(style.id)}
                        className={`p-2.5 rounded-xl border text-left transition-all ${
                          captionStyleId === style.id
                            ? "border-[#3B82F6] bg-[#1D4ED8]/15"
                            : "border-[#1E2433] bg-[#141824] hover:border-[#334155]"
                        }`}
                      >
                        <div className="h-9 rounded-lg bg-[#090B10] flex items-center justify-center mb-1.5 px-1">
                          <span
                            className="text-[11px] px-1.5 py-0.5 rounded truncate"
                            style={{
                              backgroundColor: style.bg,
                              color: style.text,
                              fontWeight: style.weight,
                              textTransform: style.uppercase ? "uppercase" : "none",
                              textShadow: style.shadow,
                            }}
                          >
                            CLIP <span style={{ color: style.accent }}>VIRAL</span>
                          </span>
                        </div>
                        <p className="text-[11px] text-[#E5E7EB] font-medium truncate">{style.name}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: TRIM & CROP */}
            {activeTab === "trim" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-[#0B0D13] border border-[#1E2433]">
                    <label className="block text-[11px] text-[#8F98AD] mb-1">Start Time (sec)</label>
                    <input
                      type="number"
                      min={0}
                      max={Math.max(0, trimEnd - 1)}
                      step="0.5"
                      value={trimStart}
                      onChange={(e) => {
                        const v = Math.max(0, Math.min(trimEnd - 1, Number(e.target.value)));
                        setTrimStart(v);
                        if (playhead < v) seekTo(v);
                      }}
                      className="w-full bg-[#141824] border border-[#252C3F] rounded-lg px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div className="p-3 rounded-xl bg-[#0B0D13] border border-[#1E2433]">
                    <label className="block text-[11px] text-[#8F98AD] mb-1">End Time (sec)</label>
                    <input
                      type="number"
                      min={trimStart + 1}
                      max={duration}
                      step="0.5"
                      value={trimEnd}
                      onChange={(e) => {
                        const v = Math.max(trimStart + 1, Math.min(duration, Number(e.target.value)));
                        setTrimEnd(v);
                        if (playhead > v) seekTo(v);
                      }}
                      className="w-full bg-[#141824] border border-[#252C3F] rounded-lg px-3 py-2 text-sm text-white"
                    />
                  </div>
                </div>

                <label className="flex items-center justify-between p-3 rounded-xl bg-[#141824] border border-[#1E2433] text-xs">
                  <div>
                    <p className="font-medium text-white">Smart Face Auto-Track</p>
                    <p className="text-[11px] text-[#8F98AD]">Automatically keeps the active speaker centered in 9:16</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={smartFaceTrack}
                    onChange={(e) => setSmartFaceTrack(e.target.checked)}
                    className="w-4 h-4 accent-[#1D4ED8]"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3 rounded-xl bg-[#0B0D13] border border-[#1E2433]">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-[#8F98AD]">Crop Focus: Left ↔ Right</span>
                      <span className="font-mono text-white">{focusX}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={focusX}
                      onChange={(e) => setFocusX(Number(e.target.value))}
                      className="w-full accent-[#1D4ED8]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-[#8F98AD]">Crop Focus: Top ↕ Bottom</span>
                      <span className="font-mono text-white">{focusY}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={focusY}
                      onChange={(e) => setFocusY(Number(e.target.value))}
                      className="w-full accent-[#1D4ED8]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: LOOK & AUDIO */}
            {activeTab === "look" && (
              <div className="space-y-4">
                <div>
                  <p className="text-[11px] font-mono uppercase text-[#8F98AD] mb-2">1-Click Visual Theme Packs</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {THEME_PACKS.map((pack) => (
                      <button
                        key={pack.id}
                        type="button"
                        onClick={() => applyThemePack(pack)}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          activeThemePack === pack.id
                            ? "border-[#3B82F6] bg-[#1D4ED8]/15"
                            : "border-[#1E2433] bg-[#141824] hover:border-[#334155]"
                        }`}
                      >
                        <p className="text-xs font-semibold text-white">{pack.name}</p>
                        <p className="text-[11px] text-[#8F98AD] mt-0.5">{pack.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    {
                      label: "Auto-Cut Pauses & Silences",
                      desc: "Tightens dead air for fast viral pacing",
                      checked: autoCutPauses,
                      onChange: setAutoCutPauses,
                    },
                    {
                      label: "Dark Cinema Grade",
                      desc: "Rich contrast + subtle bottom shadow vignette",
                      checked: cinemaLook,
                      onChange: setCinemaLook,
                    },
                    {
                      label: "Dark Ambient BGM",
                      desc: "Subtle podcast tension bed under voice",
                      checked: ambientBgm,
                      onChange: setAmbientBgm,
                    },
                    {
                      label: "Punchline Zoom + Bass Drop",
                      desc: "Smooth zoom-in + sub-bass hit on final hook",
                      checked: punchlineOutro,
                      onChange: setPunchlineOutro,
                    },
                  ].map((item) => (
                    <label
                      key={item.label}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#141824] border border-[#1E2433] text-xs cursor-pointer"
                    >
                      <div>
                        <p className="font-medium text-white">{item.label}</p>
                        <p className="text-[11px] text-[#8F98AD]">{item.desc}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={(e) => item.onChange(e.target.checked)}
                        className="w-4 h-4 accent-[#1D4ED8] shrink-0"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: BRAND */}
            {activeTab === "brand" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-[#8F98AD] mb-1.5">
                      Channel Brand Kit
                    </label>
                    <select
                      value={selectedBrandKitId}
                      onChange={(e) => setSelectedBrandKitId(e.target.value)}
                      className="w-full bg-[#141824] border border-[#252C3F] text-xs rounded-xl px-3 py-2.5 text-white"
                    >
                      <option value="">No Brand Kit</option>
                      {brandKits.map((k) => (
                        <option key={k._id} value={k._id}>
                          {k.brandName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase text-[#8F98AD] mb-1.5">
                      Export Resolution
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(["1080p", "720p"] as const).map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => setQuality(q)}
                          className={`py-2 rounded-xl text-xs font-medium border ${
                            quality === q
                              ? "border-[#1D4ED8] bg-[#1D4ED8]/20 text-white"
                              : "border-[#252C3F] bg-[#141824] text-[#8F98AD]"
                          }`}
                        >
                          {q === "1080p" ? "1080p Full HD" : "720p Fast"}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <label className="flex items-center justify-between p-3 rounded-xl bg-[#141824] border border-[#1E2433] text-xs">
                  <div>
                    <p className="font-medium text-white">Show Brand Logo on Clip</p>
                    <p className="text-[11px] text-[#8F98AD]">
                      Paid plans are always watermark-free; only your own brand badge appears when enabled.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={showLogo}
                    onChange={(e) => setShowLogo(e.target.checked)}
                    className="w-4 h-4 accent-[#1D4ED8]"
                  />
                </label>
              </div>
            )}

            {/* Status / Error Feedback */}
            {error && (
              <div className="text-xs text-red-300 bg-red-950/60 border border-red-800/70 rounded-xl p-3">
                {error}
              </div>
            )}

            {exportJob && (
              <div className="rounded-xl border border-[#1D4ED8]/40 bg-[#1D4ED8]/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#93C5FD] font-medium">
                  {exportJob.status === "completed"
                    ? "Export complete! Your edited clip is ready."
                    : exportJob.status === "failed"
                      ? "Export failed — check the error message above."
                      : `Rendering edited clip (${exportJob.progressPct ?? 15}%)...`}
                </span>
                <Link
                  href="/dashboard/clips"
                  className="px-3 py-1 rounded-lg bg-[#1D4ED8] text-white cos-keep-white font-medium"
                >
                  Open My Clips →
                </Link>
              </div>
            )}
          </div>
        </section>
      </main>

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#1D4ED8] text-white cos-keep-white text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function ClipEditorPage() {
  return (
    <Suspense
      fallback={
        <main className="p-8 bg-[#0B0D13] flex-1 text-xs font-mono text-[#8F98AD]">
          Loading Video Editor...
        </main>
      }
    >
      <ClipEditorInner />
    </Suspense>
  );
}
