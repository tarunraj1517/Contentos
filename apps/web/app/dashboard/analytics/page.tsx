"use client";
import { useEffect, useState } from "react";
import { api } from "../../../lib/api";

export default function AnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.workspace
      .analytics()
      .then((res) => setData(res))
      .catch((err) => setError(err.message || "Failed to load analytics."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="p-6 md:p-8 max-w-6xl w-full space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">Creator Analytics</h1>
        <p className="text-sm text-[#8F98AD] mt-1">
          Live production throughput across your ContentOS projects, clips, and worker renders.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">{error}</div>
      )}

      {loading ? (
        <div className="p-6 rounded-xl bg-[#141821] border border-[#232938] text-sm text-[#8F98AD]">
          Loading workspace metrics...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Total Clips Created", value: data?.totalClipsCreated ?? 0 },
              { label: "Total Exported Videos", value: data?.totalExportedVideos ?? 0 },
              { label: "Monthly Processing (min)", value: data?.monthlyProcessingMinutes ?? 0 },
              { label: "Avg Render Time (sec)", value: data?.avgProcessingSec ?? 0 },
            ].map((card) => (
              <div key={card.label} className="p-5 rounded-xl bg-[#141821] border border-[#232938]">
                <p className="text-xs uppercase tracking-wider text-[#8F98AD]">{card.label}</p>
                <p className="text-3xl font-semibold text-white mt-2 font-mono">{card.value}</p>
              </div>
            ))}
          </div>

          <section className="p-5 rounded-xl bg-[#141821] border border-[#232938] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-white uppercase tracking-wider">Most Active Projects</h2>
              <span className="text-xs text-[#8F98AD] font-mono">Failed Jobs: {data?.failedJobs ?? 0}</span>
            </div>

            {!data?.mostActiveProjects?.length ? (
              <p className="text-sm text-[#8F98AD]">No projects processed yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#232938] text-xs uppercase text-[#8F98AD]">
                      <th className="py-2 pr-4">Project</th>
                      <th className="py-2 pr-4">Clips</th>
                      <th className="py-2 pr-4">Exports</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#232938]">
                    {data.mostActiveProjects.map((p: any) => (
                      <tr key={p.id}>
                        <td className="py-3 pr-4 text-white font-medium">{p.title}</td>
                        <td className="py-3 pr-4 font-mono text-[#C5CCD9]">{p.clipsGenerated}</td>
                        <td className="py-3 pr-4 font-mono text-[#C5CCD9]">{p.exportsCount}</td>
                        <td className="py-3">
                          <span className="px-2 py-0.5 rounded bg-[#0D0F14] border border-[#232938] text-xs text-[#C5CCD9]">
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="p-4 rounded-xl bg-[#11141C] border border-[#232938] text-xs text-[#8F98AD]">
            Social channel metrics (YouTube views, Instagram reach, watch time) are intentionally omitted until you
            connect official platform OAuth integrations in Settings.
          </div>
        </>
      )}
    </main>
  );
}
