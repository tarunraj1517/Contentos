"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "../../../lib/api";

const ASPECT_RATIOS = [
  { id: "9:16", label: "9:16", tag: "9:16 REELS" },
  { id: "4:5", label: "4:5", tag: "4:5 FEED" },
  { id: "1:1", label: "1:1", tag: "1:1 SQUARE" },
  { id: "16:9", label: "16:9", tag: "16:9 WIDE" },
] as const;

const CAPTION_LANGUAGES = ["English", "Hindi", "Hinglish"] as const;
const CAPTION_POSITIONS = [
  { id: "top", label: "Top" },
  { id: "center", label: "Middle" },
  { id: "bottom", label: "Bottom" },
] as const;
const CAPTION_SIZES = [
  { id: "sm", label: "Small", px: "14px" },
  { id: "md", label: "Medium", px: "17px" },
  { id: "lg", label: "Large", px: "21px" },
] as const;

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
    serif: false,
    twoTier: true,
  },
  {
    id: "hormozi",
    name: "Hormozi Bold",
    bg: "transparent",
    text: "#FFFFFF",
    accent: "#FACC15",
    weight: 900,
    uppercase: true,
    shadow: "0 2px 10px rgba(0,0,0,0.95)",
    serif: false,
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
    serif: false,
  },
  {
    id: "clean_minimal",
    name: "Clean Minimal",
    bg: "rgba(17,19,24,0.76)",
    text: "#F3F4F6",
    accent: "#93C5FD",
    weight: 600,
    uppercase: false,
    shadow: "none",
    serif: false,
  },
  {
    id: "neon_cyan",
    name: "Neon Cyan",
    bg: "rgba(0,0,0,0.68)",
    text: "#FFFFFF",
    accent: "#22D3EE",
    weight: 800,
    uppercase: true,
    shadow: "0 0 12px rgba(34,211,238,0.75)",
    serif: false,
  },
  {
    id: "box_highlight",
    name: "Box Highlight",
    bg: "#1D4ED8",
    text: "#FFFFFF",
    accent: "#FDE047",
    weight: 800,
    uppercase: false,
    shadow: "none",
    serif: false,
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
    serif: false,
  },
  {
    id: "editorial_serif",
    name: "Editorial Serif",
    bg: "rgba(0,0,0,0.68)",
    text: "#FAF8F5",
    accent: "#F59E0B",
    weight: 700,
    uppercase: false,
    shadow: "none",
    serif: true,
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
    serif: false,
  },
  {
    id: "creator_coral",
    name: "Creator Coral",
    bg: "rgba(0,0,0,0.74)",
    text: "#FFFFFF",
    accent: "#FB7185",
    weight: 800,
    uppercase: true,
    shadow: "none",
    serif: false,
  },
  {
    id: "subtle_shadow",
    name: "Subtle Shadow",
    bg: "transparent",
    text: "#F9FAFB",
    accent: "#60A5FA",
    weight: 700,
    uppercase: false,
    shadow: "0 2px 7px rgba(0,0,0,0.95)",
    serif: false,
  },
] as const;

const SAMPLE_SCRIPTS: Record<(typeof CAPTION_LANGUAGES)[number], string[]> = {
  English: ["Turn", "one", "long", "video", "into", "10", "viral", "clips"],
  Hindi: ["एक", "लंबे", "वीडियो", "से", "10", "वायरल", "क्लिप्स", "बनाएं"],
  Hinglish: ["Ek", "lambe", "video", "se", "10", "viral", "clips", "banao"],
};


const THEME_PACKS = [
  {
    id: "podcast_gold",
    name: "Podcast Gold",
    desc: "2-tier amber glow + dark studio look",
    style: "podcast_gold_glow",
    position: "bottom" as const,
    size: "md" as const,
    cinemaLook: true,
    smartFaceCrop: true,
    autoCutPauses: true,
    ambientBgm: false,
    punchlineOutro: false,
  },
  {
    id: "magazine_editorial",
    name: "Magazine Editorial",
    desc: "Clean serif + sharp pacing cuts",
    style: "editorial_serif",
    position: "bottom" as const,
    size: "md" as const,
    cinemaLook: false,
    smartFaceCrop: true,
    autoCutPauses: true,
    ambientBgm: false,
    punchlineOutro: false,
  },
  {
    id: "comic_burst",
    name: "Comic Burst Pop",
    desc: "Bold yellow hooks + punchline drop",
    style: "hormozi",
    position: "center" as const,
    size: "lg" as const,
    cinemaLook: false,
    smartFaceCrop: true,
    autoCutPauses: true,
    ambientBgm: false,
    punchlineOutro: true,
  },
  {
    id: "dark_cinema",
    name: "Dark Cinema",
    desc: "Neon cyan + moody BGM + bass drop",
    style: "neon_cyan",
    position: "bottom" as const,
    size: "md" as const,
    cinemaLook: true,
    smartFaceCrop: true,
    autoCutPauses: true,
    ambientBgm: true,
    punchlineOutro: true,
  },
] as const;

function formatExpiryLabel(clip: any) {
  if (!clip.expiresAt) return "Deletes in 72h";
  const hrs = Math.max(1, Math.round((new Date(clip.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60)));
  return clip.downloaded ? `Deletes in ${hrs}h (downloaded)` : `Deletes in ${hrs}h`;
}

export default function AiStudioPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [projectId, setProjectId] = useState("");
  const [sourceMode, setSourceMode] = useState<"upload" | "youtube">("upload");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [localVideoUrl, setLocalVideoUrl] = useState<string>("");

  const [aspectRatio, setAspectRatio] = useState<(typeof ASPECT_RATIOS)[number]["id"]>("9:16");
  const [language, setLanguage] = useState<(typeof CAPTION_LANGUAGES)[number]>("Hinglish");
  const [captionPosition, setCaptionPosition] = useState<(typeof CAPTION_POSITIONS)[number]["id"]>("bottom");
  const [captionSize, setCaptionSize] = useState<(typeof CAPTION_SIZES)[number]["id"]>("md");
  const [captionStyle, setCaptionStyle] = useState<string>("podcast_gold_glow");
  const [clipCount, setClipCount] = useState(3);
  const [activeThemePack, setActiveThemePack] = useState<string>("podcast_gold");
  const [cinemaLook, setCinemaLook] = useState(true);
  const [smartFaceCrop, setSmartFaceCrop] = useState(true);
  const [autoCutPauses, setAutoCutPauses] = useState(true);
  const [ambientBgm, setAmbientBgm] = useState(false);
  const [punchlineOutro, setPunchlineOutro] = useState(false);
  const [refPrompt, setRefPrompt] = useState("");
  const [refMatchNote, setRefMatchNote] = useState("");

  const [playing, setPlaying] = useState(true);
  const [wordIdx, setWordIdx] = useState(5);
  const [tick, setTick] = useState(4);

  const [activeJob, setActiveJob] = useState<any>(null);
  const [generatedClips, setGeneratedClips] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const activeStyle = useMemo(
    () => CAPTION_STYLES.find((s) => s.id === captionStyle) || CAPTION_STYLES[0],
    [captionStyle]
  );

  const activeRatioObj = useMemo(
    () => ASPECT_RATIOS.find((r) => r.id === aspectRatio) || ASPECT_RATIOS[0],
    [aspectRatio]
  );

  const activeSizePx = useMemo(
    () => (CAPTION_SIZES.find((s) => s.id === captionSize) || CAPTION_SIZES[1]).px,
    [captionSize]
  );

  useEffect(() => {
    api.projects
      .list()
      .then((res) => {
        setProjects(res.projects || []);
        if (res.projects?.length) setProjectId(res.projects[0]._id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!file) {
      setLocalVideoUrl("");
      return;
    }
    const url = URL.createObjectURL(file);
    setLocalVideoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!playing) return;
    const words = SAMPLE_SCRIPTS[language];
    const timer = setInterval(() => {
      setWordIdx((prev) => (prev + 1) % words.length);
      setTick((prev) => (prev + 1) % 32);
    }, 620);
    return () => clearInterval(timer);
  }, [playing, language]);

  async function refreshGeneratedClips(targetProjectId?: string) {
    try {
      const res = await api.clips.list(targetProjectId ? { projectId: targetProjectId } : undefined);
      setGeneratedClips(res.clips || []);
    } catch {}
  }

  useEffect(() => {
    if (!activeJob?.jobId) return;
    if (activeJob.status === "completed" || activeJob.status === "failed") {
      if (activeJob.status === "completed") {
        refreshGeneratedClips(activeJob.projectId || projectId);
      }
      return;
    }
    const timer = setInterval(async () => {
      try {
        const res = await api.jobs.get(activeJob.jobId);
        setActiveJob(res.job);
        if (res.job?.status === "completed") {
          refreshGeneratedClips(res.job.projectId || projectId);
        }
      } catch {}
    }, 3000);
    return () => clearInterval(timer);
  }, [activeJob?.jobId, activeJob?.status, activeJob?.projectId, projectId]);

  function applyThemePack(packId: string) {
    const pack = THEME_PACKS.find((p) => p.id === packId);
    if (!pack) return;
    setActiveThemePack(pack.id);
    setCaptionStyle(pack.style);
    setCaptionPosition(pack.position);
    setCaptionSize(pack.size);
    setCinemaLook(pack.cinemaLook);
    setSmartFaceCrop(pack.smartFaceCrop);
    setAutoCutPauses(pack.autoCutPauses);
    setAmbientBgm(pack.ambientBgm);
    setPunchlineOutro(pack.punchlineOutro);
  }

  function matchReferenceFromText(input: string) {
    const t = input.toLowerCase();
    if (/magazine|editorial|serif|cream|minimal|clean|calm/.test(t)) {
      applyThemePack("magazine_editorial");
      setRefMatchNote("Matched Magazine Editorial: serif captions + crisp pause cuts.");
    } else if (/neon|cyan|cyber|tech|dark bgm|mysterious|horror/.test(t)) {
      applyThemePack("dark_cinema");
      setRefMatchNote("Matched Dark Cinema: Neon Cyan glow + Dark Cinema Look + Ambient BGM.");
    } else if (/comic|hormozi|fast|meme|punch|yellow|burst|funny/.test(t)) {
      applyThemePack("comic_burst");
      setRefMatchNote("Matched Comic Burst Pop: Hormozi Bold + Auto Pause Cut + Punchline Outro Drop.");
    } else {
      applyThemePack("podcast_gold");
      setRefMatchNote("Matched Podcast Gold: 2-tier amber glow captions + Dark Cinema Look + Smart Face Crop.");
    }
  }

  function handleReferenceImageUpload(imgFile: File | null) {
    if (!imgFile) return;
    const url = URL.createObjectURL(imgFile);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 32;
        canvas.height = 32;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, 32, 32);
          const data = ctx.getImageData(0, 0, 32, 32).data;
          let r = 0, g = 0, b = 0, warm = 0, cyan = 0, bright = 0;
          const pixels = data.length / 4;
          for (let i = 0; i < data.length; i += 4) {
            const pr = data[i], pg = data[i + 1], pb = data[i + 2];
            r += pr; g += pg; b += pb;
            if (pr > 180 && pg > 120 && pb < 100) warm++;
            if (pb > 150 && pg > 150 && pr < 120) cyan++;
            if ((pr + pg + pb) / 3 > 165) bright++;
          }
          const avgLuma = (r + g + b) / (3 * pixels);
          if (cyan > pixels * 0.04) {
            applyThemePack("dark_cinema");
            setRefMatchNote("Analyzed reference frame: detected cool cyan highlights → applied Dark Cinema.");
          } else if (bright > pixels * 0.45 && avgLuma > 135) {
            applyThemePack("magazine_editorial");
            setRefMatchNote("Analyzed reference frame: detected bright editorial palette → applied Magazine Editorial.");
          } else if (warm > pixels * 0.03 && avgLuma < 110) {
            applyThemePack("podcast_gold");
            setRefMatchNote("Analyzed reference frame: detected dark studio + warm gold glow → applied Podcast Gold.");
          } else {
            applyThemePack("comic_burst");
            setRefMatchNote("Analyzed reference frame: detected high-energy contrast → applied Comic Burst Pop.");
          }
        }
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.src = url;
  }

  async function handleStartProcessing(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      let targetProjectId = projectId;
      if (!targetProjectId) {
        const created = await api.projects.create({
          title:
            sourceMode === "upload" && file
              ? file.name.replace(/\.[^.]+$/, "")
              : "AI Clip Session",
          sourceType: sourceMode,
          youtubeUrl: sourceMode === "youtube" ? youtubeUrl.trim() : "",
        });
        targetProjectId = created.project._id;
        setProjectId(targetProjectId);
      }

      if (sourceMode === "upload") {
        if (!file) throw new Error("Please select a video file to upload.");
        const presign = await api.jobs.presignUpload({
          projectId: targetProjectId,
          filename: file.name,
          contentType: file.type || "video/mp4",
          fileSizeBytes: file.size,
        });
        if (presign.uploadUrl) {
          const uploadRes = await fetch(presign.uploadUrl, {
            method: "PUT",
            headers: { "Content-Type": file.type || "video/mp4" },
            body: file,
          });
          if (!uploadRes.ok) {
            throw new Error("Could not upload your video right now. Please try again.");
          }
        }
      } else if (!youtubeUrl.trim()) {
        throw new Error("Please paste a valid YouTube video link.");
      }

      const queued = await api.jobs.enqueue({
        projectId: targetProjectId,
        type: "ai_detect_clips",
        payload: {
          sourceType: sourceMode,
          youtubeUrl: sourceMode === "youtube" ? youtubeUrl.trim() : "",
          aspectRatio,
          language,
          captionStyle,
          captionPosition,
          captionSize,
          clipCount,
          cinemaLook,
          smartFaceCrop,
          autoCutPauses,
          ambientBgm,
          punchlineOutro,
          autoCaptions: true,
        },
        idempotencyKey: `studio_${targetProjectId}_${Date.now()}`,
      });

      setActiveJob(queued.job);
    } catch (err: any) {
      setError(err.message || "Unable to start clip generation right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDownload(clip: any) {
    try {
      const res = await api.clips.downloadUrl(clip.jobId, clip.clipIndex);
      if (res.downloadUrl) {
        window.open(res.downloadUrl, "_blank", "noopener,noreferrer");
        setGeneratedClips((prev) =>
          prev.map((c) =>
            c.id === clip.id
              ? { ...c, downloaded: true, expiresAt: res.expiresAt || c.expiresAt }
              : c
          )
        );
      }
    } catch (err: any) {
      setError(err.message || "Could not start download. Please try again.");
    }
  }

  const words = SAMPLE_SCRIPTS[language];
  const windowStart = wordIdx < 4 ? 0 : 4;
  const visibleWords = words.slice(windowStart, windowStart + 4);
  const localActiveIdx = wordIdx - windowStart;

  const stageWidthClass =
    aspectRatio === "9:16"
      ? "w-[235px] sm:w-[270px]"
      : aspectRatio === "4:5"
        ? "w-[265px] sm:w-[300px]"
        : aspectRatio === "1:1"
          ? "w-[280px] sm:w-[320px]"
          : "w-full max-w-[460px]";

  const stageAspectStyle =
    aspectRatio === "9:16"
      ? "9 / 16"
      : aspectRatio === "4:5"
        ? "4 / 5"
        : aspectRatio === "1:1"
          ? "1 / 1"
          : "16 / 9";

  return (
    <main className="p-4 sm:p-6 md:p-8 bg-[#0D0F14] flex-1 space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">AI Clip Generator</h1>
        <p className="text-sm text-[#8F98AD] mt-1">
          Preview and lock your caption style first, then upload a video or paste a YouTube link. Generated clips appear right below and stay saved in My Clips.
        </p>
      </div>

      {/* SECTION 1: PREVIEW BOX ON TOP + CAPTION CONTROLS DIRECTLY BELOW */}
      <section className="bg-[#141821] border border-[#232938] rounded-2xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            <h2 className="text-sm font-semibold text-white">Live Clip &amp; Caption Preview</h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[#0D0F14] border border-[#232938] text-[#8F98AD]">
              {activeStyle.name} · {language}
            </span>
          </div>

          <div className="flex items-center gap-1 bg-[#0D0F14] border border-[#232938] p-1 rounded-lg">
            {ASPECT_RATIOS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setAspectRatio(r.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                  aspectRatio === r.id
                    ? "bg-[#1D4ED8] text-white cos-keep-white"
                    : "text-[#8F98AD] hover:text-white"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* Centered Video Preview Stage */}
        <div className="flex flex-col items-center">
          <div
            className={`relative overflow-hidden rounded-2xl bg-black shadow-2xl border border-white/10 transition-all duration-300 ${stageWidthClass}`}
            style={{ aspectRatio: stageAspectStyle }}
          >
            {localVideoUrl ? (
              <video
                src={`${localVideoUrl}#t=0.1`}
                preload="metadata"
                muted
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src="/studio-preview.jpg"
                alt="Live creator clip preview"
                className="w-full h-full object-cover select-none"
              />
            )}

            <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/70 pointer-events-none" />

            <div className="absolute top-3 left-3 right-3 flex items-center justify-between text-[10px] font-mono text-white/90">
              <span className="px-2 py-0.5 rounded bg-black/55 backdrop-blur-sm">
                {activeRatioObj.tag}
              </span>
              <span className="px-2 py-0.5 rounded bg-black/55 backdrop-blur-sm">
                00:{String(tick).padStart(2, "0")} / 00:32
              </span>
            </div>

            {/* Live Dynamic Caption Overlay */}
            <div
              className="absolute inset-x-3 flex justify-center pointer-events-none"
              style={{
                top: captionPosition === "top" ? "16%" : captionPosition === "center" ? "44%" : "auto",
                bottom: captionPosition === "bottom" ? "16%" : "auto",
              }}
            >
              <div
                className="px-3 py-1.5 rounded-lg text-center max-w-[94%] leading-tight transition-all duration-150"
                style={{
                  backgroundColor: activeStyle.bg,
                  color: activeStyle.text,
                  fontWeight: activeStyle.weight,
                  textTransform: activeStyle.uppercase ? "uppercase" : "none",
                  textShadow: activeStyle.shadow,
                  fontSize: activeSizePx,
                  fontFamily: activeStyle.serif ? "Georgia, serif" : "inherit",
                }}
              >
                {"twoTier" in activeStyle && activeStyle.twoTier ? (
                  <div className="flex flex-col items-center leading-none">
                    <span className="text-[11px] italic font-bold tracking-wide text-[#FBBF24] opacity-95">
                      {visibleWords.slice(0, 2).join(" ")}
                    </span>
                    <span
                      className="text-[22px] font-black tracking-tight mt-0.5"
                      style={{ color: "#FFD54F", textShadow: "0 0 18px rgba(255,120,0,0.95), 0 2px 8px rgba(0,0,0,0.95)" }}
                    >
                      {visibleWords.slice(2).join(" ")}
                    </span>
                  </div>
                ) : (
                  visibleWords.map((w, idx) => (
                    <span
                      key={`${w}-${idx}`}
                      className={idx === localActiveIdx ? "inline-block scale-105 transition-transform mx-0.5" : "mx-0.5"}
                      style={idx === localActiveIdx ? { color: activeStyle.accent } : undefined}
                    >
                      {w}
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* Bottom Playback Bar */}
            <div className="absolute bottom-2.5 left-3 right-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="w-7 h-7 rounded-full bg-black/70 hover:bg-black/90 text-white text-xs flex items-center justify-center border border-white/15 shrink-0"
                aria-label={playing ? "Pause preview" : "Play preview"}
              >
                {playing ? "||" : "▶"}
              </button>
              <div className="flex-1 h-1.5 bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#3B82F6] rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(8, Math.round((tick / 32) * 100))}%` }}
                />
              </div>
            </div>
          </div>

          {/* CONTROLS DIRECTLY BELOW THE PREVIEW BOX */}
          <div className="w-full mt-5 pt-5 border-t border-[#232938] space-y-5">
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <div className="text-[11px] font-mono uppercase text-[#8F98AD] mb-1.5">Caption Language</div>
                <div className="grid grid-cols-3 gap-1 bg-[#0D0F14] border border-[#232938] p-1 rounded-lg">
                  {CAPTION_LANGUAGES.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => {
                        setLanguage(lang);
                        setWordIdx(0);
                      }}
                      className={`py-1.5 rounded-md text-xs font-medium transition ${
                        language === lang
                          ? "bg-[#1D4ED8] text-white cos-keep-white"
                          : "text-[#8F98AD] hover:text-white"
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-mono uppercase text-[#8F98AD] mb-1.5">Caption Position</div>
                <div className="grid grid-cols-3 gap-1 bg-[#0D0F14] border border-[#232938] p-1 rounded-lg">
                  {CAPTION_POSITIONS.map((pos) => (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => setCaptionPosition(pos.id)}
                      className={`py-1.5 rounded-md text-xs font-medium transition ${
                        captionPosition === pos.id
                          ? "bg-[#1D4ED8] text-white cos-keep-white"
                          : "text-[#8F98AD] hover:text-white"
                      }`}
                    >
                      {pos.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-mono uppercase text-[#8F98AD] mb-1.5">Caption Size</div>
                <div className="grid grid-cols-3 gap-1 bg-[#0D0F14] border border-[#232938] p-1 rounded-lg">
                  {CAPTION_SIZES.map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => setCaptionSize(sz.id)}
                      className={`py-1.5 rounded-md text-xs font-medium transition ${
                        captionSize === sz.id
                          ? "bg-[#1D4ED8] text-white cos-keep-white"
                          : "text-[#8F98AD] hover:text-white"
                      }`}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 10 Built-in Caption Style Preset Buttons */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-mono uppercase text-[#8F98AD]">
                  Choose Caption Style (11 Built-in Presets)
                </span>
                <span className="text-[11px] text-[#8F98AD]">Tap any style to preview live above</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                {CAPTION_STYLES.map((style) => {
                  const selected = style.id === captionStyle;
                  const samplePre = language === "Hindi" ? "क्लिप" : "CLIP";
                  const sampleWord = language === "Hindi" ? "वायरल" : "VIRAL";
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => setCaptionStyle(style.id)}
                      className={`text-left rounded-xl p-2.5 bg-[#0D0F14] border transition ${
                        selected
                          ? "border-[#3B82F6] ring-2 ring-[#3B82F6]/35"
                          : "border-[#232938] hover:border-[#3B82F6]/50"
                      }`}
                    >
                      <div className="h-11 rounded-lg bg-[#090B10] flex items-center justify-center px-2 overflow-hidden mb-2 border border-white/10">
                        <span
                          className="text-[11px] px-1.5 py-0.5 rounded whitespace-nowrap"
                          style={{
                            backgroundColor: style.bg,
                            color: style.text,
                            fontWeight: style.weight,
                            textTransform: style.uppercase ? "uppercase" : "none",
                            textShadow: style.shadow,
                            fontFamily: style.serif ? "Georgia, serif" : "inherit",
                          }}
                        >
                          {samplePre} <span style={{ color: style.accent }}>{sampleWord}</span>
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-medium text-white leading-snug">{style.name}</span>
                        {selected && <span className="w-2 h-2 rounded-full bg-[#3B82F6] shrink-0" aria-label="Selected" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 1-Click Visual Theme Packs */}
            <div className="pt-2">
              <div className="text-[11px] font-mono uppercase text-[#8F98AD] mb-2">
                1-Click Visual Theme Packs
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {THEME_PACKS.map((pack) => (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => applyThemePack(pack.id)}
                    className={`text-left px-3 py-2.5 rounded-xl border transition ${
                      activeThemePack === pack.id
                        ? "bg-[#1D4ED8]/15 border-[#3B82F6] text-white"
                        : "bg-[#0D0F14] border-[#232938] text-[#C5CCD9] hover:border-[#3B82F6]/50"
                    }`}
                  >
                    <div className="text-xs font-semibold text-white">{pack.name}</div>
                    <div className="text-[10px] text-[#8F98AD] mt-0.5 leading-snug">{pack.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Copy Any Edit — Reference Style Matcher */}
            <div className="pt-1">
              <div className="bg-[#0D0F14] border border-[#232938] rounded-xl p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-mono uppercase text-[#8F98AD]">
                    Copy Any Edit · Match a Reference Style
                  </span>
                  <label className="px-2.5 py-1 rounded-md bg-[#1D4ED8]/15 text-[#93C5FD] border border-[#1D4ED8]/40 text-[11px] font-medium cursor-pointer hover:bg-[#1D4ED8]/25">
                    Upload Reference Screenshot
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleReferenceImageUpload(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={refPrompt}
                    onChange={(e) => setRefPrompt(e.target.value)}
                    placeholder="Or describe a reel look (e.g. dark gold podcast, cream magazine, neon cyber)..."
                    className="flex-1 bg-[#141821] border border-[#232938] rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => matchReferenceFromText(refPrompt)}
                    className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white cos-keep-white text-xs font-medium shrink-0"
                  >
                    Match Style
                  </button>
                </div>
                {refMatchNote && (
                  <p className="text-[11px] text-emerald-400">{refMatchNote}</p>
                )}
              </div>
            </div>

            {/* Viral Podcast Enhancers */}
            <div className="pt-1">
              <div className="text-[11px] font-mono uppercase text-[#8F98AD] mb-2">
                Viral Podcast Enhancers
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {[
                  { label: "Auto Cut Pauses", active: autoCutPauses, toggle: () => setAutoCutPauses((v) => !v) },
                  { label: "Dark Cinema Look", active: cinemaLook, toggle: () => setCinemaLook((v) => !v) },
                  { label: "Smart Face Crop", active: smartFaceCrop, toggle: () => setSmartFaceCrop((v) => !v) },
                  { label: "Dark Ambient BGM", active: ambientBgm, toggle: () => setAmbientBgm((v) => !v) },
                  { label: "Punchline Outro", active: punchlineOutro, toggle: () => setPunchlineOutro((v) => !v) },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={opt.toggle}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition ${
                      opt.active
                        ? "bg-[#1D4ED8]/15 border-[#3B82F6] text-white"
                        : "bg-[#0D0F14] border-[#232938] text-[#8F98AD] hover:text-white"
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    <span className={`w-2 h-2 rounded-full shrink-0 ${opt.active ? "bg-emerald-400" : "bg-[#374151]"}`} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: VIDEO SOURCE & GENERATE BAR */}
      <form
        onSubmit={handleStartProcessing}
        className="bg-[#141821] border border-[#232938] rounded-2xl p-4 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-white">Add Your Video &amp; Generate Clips</h2>
            <p className="text-xs text-[#8F98AD] mt-0.5">
              Your chosen caption style and language will be burned directly into every generated clip.
            </p>
          </div>
          <div className="flex items-center gap-1 bg-[#0D0F14] border border-[#232938] p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setSourceMode("upload")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
                sourceMode === "upload"
                  ? "bg-[#1D4ED8] text-white cos-keep-white"
                  : "text-[#8F98AD] hover:text-white"
              }`}
            >
              Upload Video
            </button>
            <button
              type="button"
              onClick={() => setSourceMode("youtube")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
                sourceMode === "youtube"
                  ? "bg-[#1D4ED8] text-white cos-keep-white"
                  : "text-[#8F98AD] hover:text-white"
              }`}
            >
              YouTube Link
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-mono uppercase text-[#8F98AD] mb-1.5">
              Video Project
            </label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full bg-[#0D0F14] border border-[#232938] rounded-lg px-3 py-2.5 text-sm text-white"
            >
              <option value="">Create new project automatically</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase text-[#8F98AD] mb-1.5">
              Clips to Cut: <span className="text-white font-semibold">{clipCount}</span>
            </label>
            <div className="flex items-center gap-3 h-[42px] bg-[#0D0F14] border border-[#232938] rounded-lg px-3">
              <input
                type="range"
                min={1}
                max={6}
                value={clipCount}
                onChange={(e) => setClipCount(Number(e.target.value))}
                className="flex-1 accent-[#1D4ED8]"
              />
              <span className="text-xs font-mono text-[#8F98AD]">{clipCount} clips</span>
            </div>
          </div>
        </div>

        {sourceMode === "upload" ? (
          <div className="bg-[#0D0F14] border border-[#232938] rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-medium text-white truncate">
                {file
                  ? `${file.name} (${(file.size / (1024 * 1024)).toFixed(1)} MB)`
                  : "Select an MP4, MOV, or MKV video from your device"}
              </div>
              <div className="text-[11px] text-[#8F98AD] mt-0.5">
                Auto-deleted 24h after download (72h if unused) to keep storage clean.
              </div>
            </div>
            <label className="px-3.5 py-2 rounded-lg bg-[#1D4ED8]/15 text-[#93C5FD] border border-[#1D4ED8]/40 text-xs font-medium cursor-pointer hover:bg-[#1D4ED8]/25 shrink-0">
              {file ? "Change Video" : "Choose Video"}
              <input
                type="file"
                accept="video/*"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>
        ) : (
          <div>
            <label className="block text-[11px] font-mono uppercase text-[#8F98AD] mb-1.5">
              YouTube Video Link
            </label>
            <input
              type="url"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full bg-[#0D0F14] border border-[#232938] rounded-xl px-3.5 py-2.5 text-sm text-white"
            />
          </div>
        )}

        {error && (
          <div className="text-xs text-red-300 bg-red-950/50 border border-red-800/60 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            {error.toLowerCase().includes("plan") && (
              <Link
                href="/dashboard/billing"
                className="px-3 py-1 rounded bg-[#1D4ED8] text-white cos-keep-white font-medium"
              >
                View Plans
              </Link>
            )}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white cos-keep-white text-sm font-semibold disabled:opacity-50 transition"
          >
            {submitting ? "Uploading & Starting..." : "Find & Cut Viral Clips"}
          </button>
        </div>

        {activeJob && (() => {
          const isFailed = activeJob.status === "failed";
          const isRetrying = activeJob.stage === "retrying" && Boolean(activeJob.userError || activeJob.lastError);
          const errMessage = activeJob.userError || activeJob.lastError || activeJob.error || "";
          const pct =
            activeJob.status === "completed"
              ? 100
              : isFailed
                ? 100
                : Math.max(8, Number(activeJob.progressPct ?? activeJob.progress ?? 10));

          if (isFailed || isRetrying) {
            return (
              <div className="bg-red-950/40 border border-red-700/60 rounded-xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-red-300">
                      {isFailed ? "Video Processing Stopped" : "Processing Issue Detected"}
                    </div>
                    <p className="text-xs text-red-200/90 leading-relaxed">
                      {errMessage || "We couldn't process this video right now. Please try uploading the MP4 file directly."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveJob(null)}
                    className="text-[11px] text-red-300 hover:text-white shrink-0"
                  >
                    Dismiss
                  </button>
                </div>
                {sourceMode === "youtube" && (
                  <button
                    type="button"
                    onClick={() => {
                      setSourceMode("upload");
                      setActiveJob(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white cos-keep-white text-xs font-medium"
                  >
                    Switch to Upload Video (Fastest)
                  </button>
                )}
              </div>
            );
          }

          return (
            <div className="bg-[#0D0F14] border border-[#232938] rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="text-white font-medium">
                  {activeJob.status === "completed"
                    ? "Clips ready! Shown below and saved to My Clips."
                    : `Processing (${activeJob.stage || "working"}) with ${activeStyle.name} · ${language}...`}
                </span>
                <span className={`font-mono shrink-0 ${activeJob.status === "completed" ? "text-emerald-400" : "text-[#60A5FA]"}`}>
                  {pct}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#1F2937] overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    activeJob.status === "completed" ? "bg-emerald-500" : "bg-[#3B82F6]"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })()}
      </form>

      {/* SECTION 3: INLINE GENERATED CLIPS (ALSO SAVED IN MY CLIPS) */}
      {generatedClips.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white">Generated Clips</h2>
              <p className="text-xs text-[#8F98AD]">
                First-frame previews ready right here — reload anytime and find them in My Clips.
              </p>
            </div>
            <Link
              href="/dashboard/clips"
              className="text-xs font-medium text-[#60A5FA] hover:underline"
            >
              Open My Clips →
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {generatedClips.map((clip) => (
              <div
                key={clip.id}
                className="bg-[#141821] border border-[#232938] rounded-xl overflow-hidden flex flex-col justify-between"
              >
                {clip.previewUrl ? (
                  <div className="aspect-[9/12] bg-black relative">
                    <video
                      src={`${clip.previewUrl}#t=0.1`}
                      preload="metadata"
                      controls
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="aspect-[9/12] bg-[#0D0F14] flex items-center justify-center text-xs text-[#8F98AD]">
                    Preview ready after render
                  </div>
                )}

                <div className="p-3.5 space-y-2.5">
                  <div>
                    <div className="text-sm font-semibold text-white truncate">
                      {clip.title || `Clip ${clip.clipIndex + 1}`}
                    </div>
                    <div className="text-[11px] font-mono text-[#8F98AD] mt-0.5">
                      {formatExpiryLabel(clip)}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownload(clip)}
                      className="py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white cos-keep-white text-xs font-medium"
                    >
                      {clip.downloaded ? "Download Again" : "Download MP4"}
                    </button>
                    <Link
                      href={`/dashboard/editor?jobId=${encodeURIComponent(clip.jobId)}&clipIndex=${clip.clipIndex}`}
                      className="py-2 rounded-lg bg-[#0D0F14] border border-[#232938] hover:border-[#3B82F6] text-xs font-medium text-white text-center"
                    >
                      Edit Clip
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
