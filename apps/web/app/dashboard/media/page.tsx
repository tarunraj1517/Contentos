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
      .catch((err) => setError(err.message || "Failed to load media library."))
      .finally(() => setLoading(false));
  }, []);

  const usedGb = ((data?.storageUsedBytes || 0) / (1024 * 1024 * 1024)).toFixed(2);
  const limitGb = data?.storageLimitGb || 5;
  const pct = Math.min(100, Math.round(((data?.storageUsedBytes || 0) / (limitGb * 1024 * 1024 * 1024)) * 100));

  const items = (data?.items || []).filter((item: any) => {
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
    <main className="p-6 md:p-8 max-w-6xl w-full space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">Media Library</h1>
        <p className="text-sm text-[#8F98AD] mt-1">
          Central vault of uploaded source videos, AI-generated clips, and Brand Studio assets.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">{error}</div>
      )}

      {/* Storage Usage Bar */}
      <div className="p-5 rounded-xl bg-[#141821] border border-[#232938] space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="uppercase tracking-wider text-[#8F98AD]">Workspace Storage</span>
          <span className="font-mono text-white">
            {usedGb} GB / {limitGb} GB ({pct}%)
          </span>
        </div>
        <div className="h-2 rounded-full bg-[#0D0F14] overflow-hidden border border-[#232938]">
          <div className="h-full bg-[#1D4ED8] transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: "All Assets" },
            { id: "original_video", label: "Original Videos" },
            { id: "generated_clip", label: "Generated Clips" },
            { id: "brand_asset", label: "Brand Assets" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setKind(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs border transition-colors ${
                kind === tab.id
                  ? "bg-[#1D4ED8]/20 border-[#1D4ED8]/50 text-white"
                  : "bg-[#141821] border-[#232938] text-[#8F98AD] hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search files or projects..."
          className="px-3 py-1.5 rounded-md bg-[#141821] border border-[#232938] text-sm text-white w-full sm:w-64 focus:outline-none focus:border-[#1D4ED8]"
        />
      </div>

      {loading ? (
        <div className="p-6 rounded-xl bg-[#141821] border border-[#232938] text-sm text-[#8F98AD]">
          Loading media assets...
        </div>
      ) : items.length === 0 ? (
        <div className="p-8 rounded-xl bg-[#141821] border border-[#232938] text-center text-sm text-[#8F98AD]">
          No media assets match your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item: any) => (
            <div key={item.id} className="p-4 rounded-xl bg-[#141821] border border-[#232938] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded bg-[#0D0F14] border border-[#232938] text-[10px] uppercase font-mono text-[#9CA3AF]">
                  {item.kind.replace("_", " ")}
                </span>
                <span className="text-xs font-mono text-[#8F98AD]">{formatBytes(item.sizeBytes)}</span>
              </div>
              <p className="text-sm font-medium text-white truncate">{item.name}</p>
              <div className="flex items-center justify-between text-xs text-[#8F98AD]">
                <span className="truncate">{item.projectTitle}</span>
                <span>{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ""}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
