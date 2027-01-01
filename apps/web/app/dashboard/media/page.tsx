"use client";
import { useEffect, useState } from "react";
import { api } from "../../../lib/api";

function formatBytes(bytes: number) {
  if (!bytes || bytes <= 0) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(val >= 10 ? 1 : 2)} ${units[idx]}`;
}

const TABS = [
  { id: "all", label: "All Assets" },
  { id: "original_video", label: "Original Videos" },
  { id: "generated_clip", label: "Generated Clips" },
  { id: "brand_asset", label: "Brand Assets" },
];

export default function MediaLibraryPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [kind, setKind] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    api.workspace
      .media()
      .then((res) => setData(res))
      .catch((err) => setError(err.message || "Failed to load uploaded files."))
      .finally(() => setLoading(false));
  }, []);

  const allItems: any[] = data?.items || [];
  const usedGb = ((data?.storageUsedBytes || 0) / (1024 * 1024 * 1024)).toFixed(2);
  const limitGb = data?.storageLimitGb || 5;
  const pct = Math.min(100, Math.round(((data?.storageUsedBytes || 0) / (limitGb * 1024 * 1024 * 1024)) * 100));

  const items = allItems.filter((item) => {
    if (kind !== "all" && item.kind !== kind) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        String(item.name || "").toLowerCase().includes(q) ||
        String(item.projectTitle || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <main className="p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold cos-tight">Uploaded Files.</h1>
          <p className="text-sm cos-muted mt-1">
            Source MP4s, rendered clips, and brand assets stored on S3.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg cos-panel cos-mono text-[11px] cos-muted self-start sm:self-auto">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span>S3 · eu-north-1 · 24h / 72h auto-clean</span>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400">
          {error}
        </div>
      )}

      {/* Storage Usage Bar */}
      <section className="cos-panel rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="cos-mono uppercase tracking-wider cos-muted">Workspace Storage</span>
            <span className="px-2 py-0.5 rounded cos-panel-2 cos-mono text-[11px] cos-muted">
              {allItems.length} files
            </span>
          </div>
          <span className="cos-mono font-medium">
            {usedGb} GB / {limitGb} GB ({pct}%)
          </span>
        </div>
        <div className="h-2 rounded-full overflow-hidden cos-panel-2">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${Math.max(pct, allItems.length ? 2 : 0)}%`,
              backgroundColor: pct >= 85 ? "#EF4444" : "var(--inv-bg)",
            }}
          />
        </div>
        <p className="text-[11px] cos-muted">
          Downloaded clips auto-delete after 24h · Unused clips auto-delete after 72h.
        </p>
      </section>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((tab) => {
            const count =
              tab.id === "all" ? allItems.length : allItems.filter((i) => i.kind === tab.id).length;
            const active = kind === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setKind(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-opacity ${
                  active ? "cos-btn-primary" : "cos-panel cos-muted hover:opacity-90"
                }`}
              >
                {tab.label} <span className="cos-mono text-[10px] opacity-75 ml-1">{count}</span>
              </button>
            );
          })}
        </div>

        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search files or projects..."
          className="px-3 py-2 rounded-lg cos-panel text-xs w-full sm:w-64 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
      </div>

      {loading ? (
        <div className="p-6 rounded-xl cos-panel text-xs cos-muted cos-mono">Loading media assets...</div>
      ) : items.length === 0 ? (
        <div className="p-10 rounded-xl cos-panel text-center text-xs cos-muted">
          No media assets match your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <article key={item.id} className="cos-panel rounded-xl p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded cos-panel-2 cos-mono text-[10px] uppercase tracking-wider cos-muted">
                    {String(item.kind || "file").replace(/_/g, " ")}
                  </span>
                  <span className="cos-mono text-xs cos-muted">{formatBytes(item.sizeBytes)}</span>
                </div>
                <p className="text-sm font-semibold truncate">{item.name}</p>
                <p className="text-xs cos-muted truncate">{item.projectTitle}</p>
              </div>
              <div
                className="pt-2.5 border-t flex items-center justify-between text-[11px] cos-mono cos-muted"
                style={{ borderColor: "var(--border)" }}
              >
                <span className={item.kind === "brand_asset" ? "text-emerald-500" : ""}>
                  {item.kind === "brand_asset" ? "Permanent" : "24h / 72h auto-clean"}
                </span>
                <span>{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ""}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
