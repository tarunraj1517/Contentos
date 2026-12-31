"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { api } from "../../../lib/api";

function AIStudioContent() {
  const searchParams = useSearchParams();
  const initialProjectId = searchParams.get("projectId") || "";

  const [projects, setProjects] = useState<any[]>([]);
  const [projectId, setProjectId] = useState(initialProjectId);
  const [sourceMode, setSourceMode] = useState<"youtube" | "upload">("youtube");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const [aspectRatio, setAspectRatio] = useState("9:16");
  const [language, setLanguage] = useState("Hinglish");
  const [clipCount, setClipCount] = useState(5);

  const [submitting, setSubmitting] = useState(false);
  const [activeJob, setActiveJob] = useState<any>(null);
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

  // Poll active job progress every 4 seconds until completed or failed
  useEffect(() => {
    if (!activeJob?.jobId) return;
    if (activeJob.status === "completed" || activeJob.status === "failed") return;

    const timer = setInterval(async () => {
      try {
        const res = await api.jobs.get(activeJob.jobId);
        if (res.job) setActiveJob(res.job);
      } catch {
        // ignore transient poll error
      }
    }, 4000);

    return () => clearInterval(timer);
  }, [activeJob]);

  async function handleStartProcessing(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      let targetProjectId = projectId;
      if (!targetProjectId) {
        const created = await api.projects.create({
          title: sourceMode === "youtube" ? "YouTube AI Clips Project" : file?.name || "Uploaded Video Project",
          sourceType: sourceMode,
          youtubeUrl: sourceMode === "youtube" ? youtubeUrl : "",
        });
        targetProjectId = created.project._id;
        setProjectId(targetProjectId);
      }

      if (sourceMode === "upload") {
        if (!file) throw new Error("Please choose an MP4/MOV video file first.");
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
          if (!uploadRes.ok) throw new Error("Direct S3 upload failed.");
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
          clipCount,
          autoCaptions: true,
        },
        idempotencyKey: `studio_${targetProjectId}_${Date.now()}`,
      });

      setActiveJob(queued.job);
    } catch (err: any) {
      setError(err.message || "Could not start AI Studio job.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="p-8 bg-[#0D0F14] flex-1 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">AI Studio</h1>
        <p className="text-sm text-[#8F98AD] mt-1">
          Upload a long video or paste a YouTube URL. Internal speech recognition detects viral moments and prepares Auto Captions.
        </p>
      </div>

      <form onSubmit={handleStartProcessing} className="bg-[#141821] border border-[#232938] rounded-xl p-6 space-y-5 max-w-3xl">
        <div>
          <label className="block text-xs font-mono text-[#8F98AD] mb-1.5">PROJECT</label>
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
          >
            <option value="">+ Auto-create new project</option>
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
            onClick={() => setSourceMode("youtube")}
            className={`px-4 py-2 text-xs font-medium rounded-md border ${
              sourceMode === "youtube" ? "border-[#1D4ED8] bg-[#1D4ED8]/20 text-white" : "border-[#232938] text-[#8F98AD]"
            }`}
          >
            YouTube URL
          </button>
          <button
            type="button"
            onClick={() => setSourceMode("upload")}
            className={`px-4 py-2 text-xs font-medium rounded-md border ${
              sourceMode === "upload" ? "border-[#1D4ED8] bg-[#1D4ED8]/20 text-white" : "border-[#232938] text-[#8F98AD]"
            }`}
          >
            Upload MP4 (Direct S3)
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

        <div className="grid sm:grid-cols-3 gap-4">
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
            <label className="block text-xs font-mono text-[#8F98AD] mb-1.5">AUTO CAPTIONS LANGUAGE</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
            >
              <option value="Hinglish">Hinglish</option>
              <option value="Hindi">Hindi</option>
              <option value="English">English</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-mono text-[#8F98AD] mb-1.5">TARGET CLIPS</label>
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
          className="bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-medium px-6 py-2.5 rounded-md"
        >
          {submitting ? "Queueing job..." : "Generate AI Clips"}
        </button>
      </form>

      {activeJob && (
        <section className="bg-[#141821] border border-[#232938] rounded-xl p-6 max-w-3xl space-y-3">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-[#93C5FD]">JOB ID: {activeJob.jobId}</span>
            <span className="uppercase px-2 py-0.5 rounded bg-[#1E2433]">{activeJob.status}</span>
          </div>
          <div className="text-sm text-[#C5CCD9]">
            Stage: <span className="font-mono text-white">{activeJob.stage}</span> ({activeJob.progressPct || 0}%)
          </div>
          <div className="h-2 bg-[#0D0F14] rounded overflow-hidden">
            <div className="h-full bg-[#1D4ED8] transition-all" style={{ width: `${activeJob.progressPct || 8}%` }} />
          </div>
          {activeJob.status === "completed" && (
            <div className="pt-2">
              <Link href="/dashboard/clips" className="text-xs font-mono text-[#86EFAC] hover:underline">
                Processing complete — Open My Clips →
              </Link>
            </div>
          )}
          {activeJob.lastError && <p className="text-xs text-red-400">{activeJob.lastError}</p>}
        </section>
      )}
    </main>
  );
}

export default function AIStudioPage() {
  return (
    <Suspense fallback={<main className="p-8 bg-[#0D0F14] flex-1 text-xs font-mono text-[#8F98AD]">Loading AI Studio...</main>}>
      <AIStudioContent />
    </Suspense>
  );
}
