"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "../../../lib/api";

export default function AnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sortBy, setSortBy] = useState<"clipsGenerated" | "exportsCount">("clipsGenerated");

  useEffect(() => {
    api.workspace
      .analytics()
      .then((res) => setData(res))
      .catch((err) => setError(err.message || "Failed to load production stats."))
      .finally(() => setLoading(false));
  }, []);

  const projects = useMemo(() => {
    const list = Array.isArray(data?.mostActiveProjects) ? [...data.mostActiveProjects] : [];
    return list.sort((a, b) => (b?.[sortBy] ?? 0) - (a?.[sortBy] ?? 0));
  }, [data, sortBy]);

  const maxClips = useMemo(
    () => Math.max(1, ...projects.map((p: any) => Number(p?.clipsGenerated || 0))),
    [projects]
  );

  return (
    <main className="p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold cos-tight">Production Stats.</h1>
          <p className="text-sm cos-muted mt-1">
            Live throughput across your projects, clips, and worker renders.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg cos-panel cos-mono text-[11px] text-emerald-500 self-start sm:self-auto">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Failed Jobs: {data?.failedJobs ?? 0}
        </span>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-6 rounded-xl cos-panel text-xs cos-muted cos-mono">
          Loading workspace metrics...
        </div>
      ) : (
        <>
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              { label: "Clips Created", value: data?.totalClipsCreated ?? 0, sub: "1080p vertical + 16:9" },
              { label: "Exported Reels", value: data?.totalExportedVideos ?? 0, sub: "Downloaded to device" },
              { label: "Minutes Used", value: data?.monthlyProcessingMinutes ?? 0, sub: "Current billing cycle" },
              { label: "Avg Render", value: `${data?.avgProcessingSec ?? 0}s`, sub: "EC2 ap-south-1 worker" },
            ].map((card) => (
              <div key={card.label} className="cos-panel rounded-xl p-5">
                <span className="cos-mono text-[11px] uppercase tracking-wider cos-muted">{card.label}</span>
                <p className="cos-mono text-2xl sm:text-3xl font-semibold mt-2.5">{card.value}</p>
                <p className="text-xs cos-muted mt-1">{card.sub}</p>
              </div>
            ))}
          </section>

          <section className="cos-panel rounded-xl overflow-hidden">
            <div
              className="px-5 py-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={{ borderColor: "var(--border)" }}
            >
              <div>
                <h2 className="text-sm font-semibold">Most Active Projects</h2>
                <p className="text-xs cos-muted mt-0.5">Throughput per video project.</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSortBy("clipsGenerated")}
                  className={`px-2.5 py-1 rounded-md cos-mono text-[11px] ${
                    sortBy === "clipsGenerated" ? "cos-btn-primary" : "cos-panel-2 cos-muted"
                  }`}
                >
                  Sort: Clips
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy("exportsCount")}
                  className={`px-2.5 py-1 rounded-md cos-mono text-[11px] ${
                    sortBy === "exportsCount" ? "cos-btn-primary" : "cos-panel-2 cos-muted"
                  }`}
                >
                  Sort: Exports
                </button>
              </div>
            </div>

            {projects.length === 0 ? (
              <div className="p-8 text-center text-xs cos-muted">
                No projects processed yet. Run your first video in AI Studio to see live stats.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr
                      className="border-b cos-mono text-[11px] uppercase tracking-wider cos-muted"
                      style={{ borderColor: "var(--border)" }}
                    >
                      <th className="py-3 px-5 font-medium">Project</th>
                      <th className="py-3 px-4 font-medium">Volume</th>
                      <th className="py-3 px-4 font-medium text-right">Clips</th>
                      <th className="py-3 px-4 font-medium text-right">Exports</th>
                      <th className="py-3 px-5 font-medium text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projects.map((p: any) => {
                      const pct = Math.max(8, Math.round(((p.clipsGenerated || 0) / maxClips) * 100));
                      return (
                        <tr
                          key={p.id || p.title}
                          className="border-b last:border-b-0"
                          style={{ borderColor: "var(--border)" }}
                        >
                          <td className="py-3.5 px-5 font-medium">{p.title}</td>
                          <td className="py-3.5 px-4 w-40">
                            <div className="h-1.5 rounded-full overflow-hidden cos-panel-2">
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${pct}%`, backgroundColor: "var(--inv-bg)" }}
                              />
                            </div>
                          </td>
                          <td className="py-3.5 px-4 cos-mono text-right">{p.clipsGenerated ?? 0}</td>
                          <td className="py-3.5 px-4 cos-mono text-right">{p.exportsCount ?? 0}</td>
                          <td className="py-3.5 px-5 text-right">
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded cos-panel-2 cos-mono text-[11px] text-emerald-500 uppercase">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              {p.status || "READY"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="cos-panel-2 rounded-xl px-4 py-3 text-xs cos-muted">
            External social metrics (YouTube views, Instagram reach) stay hidden until official platform OAuth is
            connected in Settings.
          </div>
        </>
      )}
    </main>
  );
}
