"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "../../../lib/api";

function formatExpiryLabel(clip: any) {
  if (!clip.expiresAt) return "72h retention";
  const hrs = Math.max(1, Math.round((new Date(clip.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60)));
  return clip.downloaded ? `Deletes in ${hrs}h (downloaded)` : `Deletes in ${hrs}h`;
}

export default function MyClipsPage() {
  const [clips, setClips] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [error, setError] = useState("");

  async function loadClips() {
    setLoading(true);
    setError("");
    try {
      const res = await api.clips.list({
        q: search || undefined,
        favorite: onlyFavorites || undefined,
      });
      setClips(res.clips || []);
    } catch (err: any) {
      setError(err.status === 401 ? "Please log in to view your generated clips." : err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadClips();
  }, [onlyFavorites]);

  async function toggleFavorite(clip: any) {
    await api.clips.update(clip.jobId, clip.clipIndex, { favorite: !clip.favorite });
    await loadClips();
  }

  async function handleDownload(clip: any) {
    try {
      const res = await api.clips.downloadUrl(clip.jobId, clip.clipIndex);
      if (res.downloadUrl) {
        window.open(res.downloadUrl, "_blank", "noopener,noreferrer");
        setClips((prev) =>
          prev.map((c) => (c.id === clip.id ? { ...c, downloaded: true, expiresAt: res.expiresAt || c.expiresAt } : c))
        );
      }
    } catch (err: any) {
      setError(err.message || "Could not start download. Please try again.");
    }
  }

  async function handleDelete(clip: any) {
    if (!window.confirm(`Delete clip "${clip.title}"?`)) return;
    await api.clips.remove(clip.jobId, clip.clipIndex);
    await loadClips();
  }

  return (
    <main className="p-6 md:p-8 bg-[#0D0F14] flex-1 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">My Clips</h1>
          <p className="text-sm text-[#8F98AD] mt-1">
            Preview first frames, download, or open any clip in Video Editor. Clips auto-delete 24h after download (72h if unused).
          </p>
        </div>
        <Link href="/dashboard/ai-studio" className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white cos-keep-white text-sm font-medium px-4 py-2 rounded-md">
          + Generate More Clips
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && loadClips()}
          placeholder="Search clips by title or hook..."
          className="bg-[#141821] border border-[#232938] rounded-md px-3 py-2 text-sm text-white w-72"
        />
        <button
          onClick={loadClips}
          className="border border-[#232938] bg-[#141821] hover:bg-[#1A202E] text-xs font-mono px-4 py-2 rounded-md text-white"
        >
          Search
        </button>
        <label className="flex items-center gap-2 text-xs text-[#C5CCD9] ml-2">
          <input
            type="checkbox"
            checked={onlyFavorites}
            onChange={(e) => setOnlyFavorites(e.target.checked)}
          />
          Favorites only
        </label>
      </div>

      {error && (
        <div className="text-xs text-red-300 bg-red-950/50 border border-red-800/60 rounded-md p-3">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-xs font-mono text-[#8F98AD]">Loading clips...</p>
      ) : !clips.length ? (
        <div className="bg-[#141821] border border-[#232938] rounded-lg p-10 text-center text-sm text-[#8F98AD]">
          No clips yet. Run your first video through AI Clip Generator to see clips here.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {clips.map((c) => (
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
                  Video Preview Unavailable
                </div>
              )}

              <div className="p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#8F98AD]">
                  <span>{c.duration ? `${c.duration}s` : "Short"}</span>
                  <span>{formatExpiryLabel(c)}</span>
                </div>
                <h2 className="font-semibold text-base leading-snug text-white">{c.title}</h2>
                {c.hook && <p className="text-xs text-[#93C5FD]">Hook: {c.hook}</p>}
                {c.reason && <p className="text-xs text-[#8F98AD] line-clamp-2">{c.reason}</p>}
              </div>

              <div className="px-4 py-3 border-t border-[#232938] bg-[#11141C] flex items-center justify-between text-xs">
                <Link
                  href={`/dashboard/editor?jobId=${c.jobId}&clipIndex=${c.clipIndex}`}
                  className="font-medium text-[#93C5FD] hover:underline"
                >
                  Open in Editor
                </Link>
                <div className="flex items-center gap-3 text-[#8F98AD]">
                  <button onClick={() => toggleFavorite(c)} className={c.favorite ? "text-amber-400" : "hover:text-white"}>
                    {c.favorite ? "Saved" : "Favorite"}
                  </button>
                  <button onClick={() => handleDownload(c)} className="hover:text-white font-medium text-white">
                    Download
                  </button>
                  <button onClick={() => handleDelete(c)} className="hover:text-red-400">
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
