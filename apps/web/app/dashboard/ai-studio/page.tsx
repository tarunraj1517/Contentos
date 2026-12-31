"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { api } from "../../../lib/api";

const CAPTION_PRESETS = [
  { id: "hormozi", label: "Hormozi Bold" },
  { id: "viral_yellow", label: "Viral Yellow" },
  { id: "clean_minimal", label: "Clean Minimal" },
  { id: "neon_cyan", label: "Neon Cyan" },
  { id: "box_highlight", label: "Box Highlight" },
  { id: "karaoke_pop", label: "Karaoke Pop" },
  { id: "editorial_serif", label: "Editorial Serif" },
  { id: "high_contrast", label: "High Contrast" },
  { id: "creator_coral", label: "Creator Coral" },
  { id: "subtle_shadow", label: "Subtle Shadow" },
];

function formatHoursLeft(expiresAt?: string) {
  if (!expiresAt) return "72h left";
  const hrs = Math.max(1, Math.round((new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60)));
  return `${hrs}h left`;
}

function AIStudioContent() {
  const searchParams = useSearchParams();
  const initialProjectId = searchParams.get("projectId") || "";

  const [projects, setProjects] = useState<any[]>([]);
  const [projectId, setProjectId] = useState(initialProjectId);
  const [sourceMode, setSourceMode] = useState<"upload" | "youtube">("upload");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const [aspectRatio, setAspectRatio] = useState("9:16");
  const [language, setLanguage] = useState<"English" | "Hindi" | "Hinglish">("English");
  const [captionStyle, setCaptionStyle] = useState("hormozi");
  const [clipCount, setClipCount] = useState(5);

  const [submitting, setSubmitting] = useState(false);
  const [activeJob, setActiveJob] = useState<any>(null);
  const [generatedClips, setGeneratedClips] = useState<any[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api.projects
      .list()
      .then((res) => {
        const list = res.projects || [];
        setProjects(list);
        if (!initialProjectId && list.length > 0) setProjectId(list[0]._id);
      })
      .catch(() => {});
  }, [initialProjectId]);

  // Poll active job progress every 4 seconds; load generated clips right on this page once done
  useEffect(() => {
    if (!activeJob?.jobId) return;
    if (activeJob.status === "completed") {
      api.clips
        .list({ projectId: activeJob.projectId || projectId || undefined })
        .then((res) => setGeneratedClips((res.clips || []).slice(0, 12)))
        .catch(() => {});
      return;
    }
    if (activeJob.status === "failed") return;

    const timer = setInterval(async () => {
      try {
        const res = await api.jobs.get(activeJob.jobId);
        if (res.job) setActiveJob(res.job);
      } catch {
        // ignore transient poll error
      }
    }, 4000);

    return () => clearInterval(timer);
  }, [activeJob, projectId]);

  async function handleStartProcessing(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setGeneratedClips([]);
    setSubmitting(true);

    try {
      let targetProjectId = projectId;
      if (!targetProjectId) {
        const created = await api.projects.create({
          title: sourceMode === "youtube" ? "YouTube Video Project" : file?.name || "Uploaded Video Project",
          sourceType: sourceMode,
          youtubeUrl: sourceMode === "youtube" ? youtubeUrl : "",
        });
        targetProjectId = created.project._id;
        setProjectId(targetProjectId);
      }

      if (sourceMode === "upload") {
        if (!file) throw new Error("Please select an MP4 or MOV video file first.");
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
          if (!uploadRes.ok) throw new Error("Your video upload couldn't complete. Please try again.");
        }
      } else {
        if (!youtubeUrl.includes("youtube.com") && !youtubeUrl.includes("youtu.be")) {
          throw new Error("Please enter a valid YouTube video URL.");
        }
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
          clipCount,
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
          prev.map((c) => (c.id === clip.id ? { ...c, downloaded: true, expiresAt: res.expiresAt || c.expiresAt } : c))
        );
      }
    } catch (err: any) {
      setError(err.message || "Could not start download. Please try again.");
    }
  }

  return (
    <main className="p-6 md:p-8 bg-[#0D0F14] flex-1 space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">AI Clip Generator</h1>
        <p className="text-sm text-[#8F98AD] mt-1">
          Upload a video or paste a YouTube link. Generated clips appear right below and stay saved in My Clips.
        </p>
      </div>

      <form onSubmit={handleStartProcessing} className="bg-[#141821] border border-[#232938] rounded-xl p-6 space-y-5 max-w-3xl">
        <div>
          <label className="block text-xs font-mono text-[#8F98AD] mb-1.5">VIDEO PROJECT</label>
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
          >
            <option value="">+ Create a new project automatically</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.title} ({p.folder})
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSourceMode("upload")}
            className={`px-4 py-2 text-xs font-medium rounded-md border ${
              sourceMode === "upload" ? "border-[#1D4ED8] bg-[#1D4ED8]/20 text-white" : "border-[#232938] text-[#8F98AD]"
            }`}
          >
            Upload Video File
          </button>
          <button
            type="button"
            onClick={() => setSourceMode("youtube")}
            className={`px-4 py-2 text-xs font-medium rounded-md border ${
              sourceMode === "youtube" ? "border-[#1D4ED8] bg-[#1D4ED8]/20 text-white" : "border-[#232938] text-[#8F98AD]"
            }`}
          >
            YouTube Link
          </button>
        </div>

        {sourceMode === "youtube" ? (
          <div>
            <label className="block text-xs font-mono text-[#8F98AD] mb-1.5">YOUTUBE VIDEO URL</label>
            <input
              type="url"
              required
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2.5 text-sm text-white"
            />
          </div>
        ) : (
          <div>
            <label className="block text-xs font-mono text-[#8F98AD] mb-1.5">VIDEO FILE (MP4 / MOV)</label>
            <input
              type="file"
              accept="video/*"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-[#C5CCD9] bg-[#0D0F14] border border-[#232938] rounded-md p-3"
            />
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-mono text-[#8F98AD] mb-1.5">ASPECT RATIO</label>
            <select
              value={aspectRatio}
              onChange={(e) => setAspectRatio(e.target.value)}
              className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
            >
              <option value="9:16">9:16 (Reels / Shorts)</option>
              <option value="1:1">1:1 (Square)</option>
              <option value="4:5">4:5 (Feed)</option>
              <option value="16:9">16:9 (Landscape)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-mono text-[#8F98AD] mb-1.5">CAPTION LANGUAGE</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as "English" | "Hindi" | "Hinglish")}
              className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
              <option value="Hinglish">Hinglish</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-mono text-[#8F98AD] mb-1.5">CAPTION STYLE</label>
            <select
              value={captionStyle}
              onChange={(e) => setCaptionStyle(e.target.value)}
              className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
            >
              {CAPTION_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-mono text-[#8F98AD] mb-1.5">NUMBER OF CLIPS</label>
            <input
              type="number"
              min={1}
              max={15}
              value={clipCount}
              onChange={(e) => setClipCount(Number(e.target.value))}
              className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        {error && (
          <div className="text-xs text-red-300 bg-red-950/50 border border-red-800/60 rounded-md p-3">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white cos-keep-white text-sm font-medium px-6 py-2.5 rounded-md"
        >
          {submitting ? "Uploading & Starting..." : "Find & Cut Viral Clips"}
        </button>
      </form>

      {/* Live Progress */}
      {activeJob && (
        <section className="bg-[#141821] border border-[#232938] rounded-xl p-6 max-w-3xl space-y-3">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-[#93C5FD]">STATUS</span>
            <span className="uppercase px-2 py-0.5 rounded bg-[#1E2433] text-white">{activeJob.status}</span>
          </div>
          <div className="text-sm text-[#C5CCD9]">
            Progress: <span className="font-mono text-white">{activeJob.progressPct || 0}%</span> ({activeJob.stage || "queued"})
          </div>
          <div className="h-2 bg-[#0D0F14] rounded overflow-hidden">
            <div className="h-full bg-[#1D4ED8] transition-all" style={{ width: `${activeJob.progressPct || 8}%` }} />
          </div>
          {activeJob.status === "completed" && (
            <div className="pt-1 flex items-center justify-between text-xs">
              <span className="text-emerald-400">Your clips are ready below and also saved in My Clips.</span>
              <Link href="/dashboard/clips" className="font-mono text-[#93C5FD] hover:underline">
                View All in My Clips →
              </Link>
            </div>
          )}
          {(activeJob.error || activeJob.lastError) && (
            <p className="text-xs text-red-300">{activeJob.error || activeJob.lastError}</p>
          )}
        </section>
      )}

      {/* Generated Clips Inline Results (with First-Frame Video Preview) */}
      {generatedClips.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">Generated Clips ({generatedClips.length})</h2>
              <p className="text-xs text-[#8F98AD]">
                Auto-deletes 24h after download (or 72h if unused). Reload anytime and find them in My Clips.
              </p>
            </div>
            <Link href="/dashboard/clips" className="text-xs font-mono text-[#60A5FA] hover:underline">
              Open My Clips →
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {generatedClips.map((c) => (
              <div key={c.id} className="bg-[#141821] border border-[#232938] rounded-xl overflow-hidden flex flex-col justify-between">
                {c.previewUrl ? (
                  <div className="aspect-[9/12] bg-black relative">
                    <video
                      src={`${c.previewUrl}#t=0.1`}
                      controls
                      preload="metadata"
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="aspect-[9/12] bg-[#0D0F14] flex items-center justify-center text-xs font-mono text-[#8F98AD]">
                    Preview ready in My Clips
                  </div>
                )}

                <div className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#8F98AD]">
                    <span>{c.duration ? `${c.duration}s` : "Short"}</span>
                    <span>{formatHoursLeft(c.expiresAt)}</span>
                  </div>
                  <h3 className="font-semibold text-sm text-white line-clamp-2">{c.title}</h3>
                  {c.hook && <p className="text-xs text-[#93C5FD] line-clamp-2">{c.hook}</p>}
                </div>

                <div className="px-4 py-3 border-t border-[#232938] bg-[#11141C] flex items-center justify-between text-xs">
                  <Link
                    href={`/dashboard/editor?jobId=${c.jobId}&clipIndex=${c.clipIndex}`}
                    className="font-medium text-[#93C5FD] hover:underline"
                  >
                    Edit Clip
                  </Link>
                  <button
                    onClick={() => handleDownload(c)}
                    className="px-3 py-1 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white cos-keep-white font-medium"
                  >
                    Download
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export default function AIStudioPage() {
  return (
    <Suspense fallback={<main className="p-8 bg-[#0D0F14] flex-1 text-xs font-mono text-[#8F98AD]">Loading AI Clip Generator...</main>}>
      <AIStudioContent />
    </Suspense>
  );
}
