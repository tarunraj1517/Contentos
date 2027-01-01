"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "../../../lib/api";

function formatExpiryLabel(clip: any) {
  if (!clip.expiresAt) return "72h left";
  const hrs = Math.max(1, Math.round((new Date(clip.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60)));
  return clip.downloaded ? `${hrs}h left (downloaded)` : `${hrs}h left`;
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
    <main className="p-5 sm:p-8 flex-1 max-w-6xl w-full mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold cos-tight">My Clips.</h1>
          <p className="text-sm cos-muted mt-1">
            Download or fine-tune in the editor. Auto-deletes 24h after download (72h idle).
          </p>
        </div>
        <Link href="/dashboard/ai-studio" className="cos-btn-primary text-xs font-semibold px-4 py-2.5 rounded-lg self-start sm:self-auto">
          + New Clips
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && loadClips()}
          placeholder="Search clips..."
          className="cos-panel-2 rounded-lg px-3 py-2 text-xs w-full sm:w-64 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
        <button
          type="button"
          onClick={loadClips}
          className="cos-panel hover:opacity-85 text-xs cos-mono px-3.5 py-2 rounded-lg"
        >
          Search
        </button>
        <button
          type="button"
          onClick={() => setOnlyFavorites((v) => !v)}
          className={`px-3 py-2 rounded-lg text-xs font-medium border ${
            onlyFavorites ? "cos-btn-primary font-semibold" : "cos-panel cos-muted"
          }`}
        >
          {onlyFavorites ? "★ Favorites" : "☆ Favorites"}
        </button>
      </div>

      {error && (
        <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg p-3">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-xs cos-mono cos-muted">Loading clips...</p>
      ) : !clips.length ? (
        <div className="cos-panel rounded-xl p-10 text-center space-y-3">
          <p className="text-sm cos-muted">No clips yet. Run a video through AI Studio to generate reels.</p>
          <Link href="/dashboard/ai-studio" className="inline-block cos-btn-primary text-xs font-semibold px-4 py-2 rounded-lg">
            Open AI Studio →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {clips.map((c) => (
            <div key={c.id} className="cos-panel rounded-xl overflow-hidden flex flex-col justify-between">
              <div>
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
                  <div className="aspect-[9/12] cos-panel-2 flex items-center justify-center text-xs cos-mono cos-muted">
                    Preview unavailable
                  </div>
                )}

                <div className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] cos-mono cos-muted">
                    <span>{c.duration ? `${c.duration}s` : "Short"}</span>
                    <span className={c.downloaded ? "text-amber-400" : ""}>{formatExpiryLabel(c)}</span>
                  </div>
                  <h2 className="font-semibold text-sm leading-snug">{c.title}</h2>
                  {c.hook && <p className="text-xs text-emerald-400 line-clamp-1">{c.hook}</p>}
                  {c.reason && <p className="text-xs cos-muted line-clamp-2">{c.reason}</p>}
                </div>
              </div>

              <div
                className="px-4 py-3 border-t flex items-center justify-between gap-2 text-xs"
                style={{ borderColor: "var(--border)" }}
              >
                <Link
                  href={`/dashboard/editor?jobId=${c.jobId}&clipIndex=${c.clipIndex}`}
                  className="px-2.5 py-1.5 rounded-md cos-panel-2 font-medium hover:opacity-85"
                >
                  Edit
                </Link>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => toggleFavorite(c)}
                    className={c.favorite ? "text-amber-400 font-medium" : "cos-muted hover:opacity-100"}
                  >
                    {c.favorite ? "Saved" : "Save"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(c)}
                    className="px-2.5 py-1.5 rounded-md cos-btn-primary font-semibold"
                  >
                    Download
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c)}
                    className="cos-muted hover:text-red-400"
                  >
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
