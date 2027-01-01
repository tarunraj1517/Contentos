"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "../../lib/api";

export default function DashboardOverviewPage() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [authRequired, setAuthRequired] = useState(false);
  const [loading, setLoading] = useState(true);
  const [quickUrl, setQuickUrl] = useState("");

  useEffect(() => {
    api.overview
      .get()
      .then((res) => setData(res))
      .catch((err) => {
        if (err.status === 401) setAuthRequired(true);
      })
      .finally(() => setLoading(false));
  }, []);

  function handleQuickGenerate(e: React.FormEvent) {
    e.preventDefault();
    const target = quickUrl.trim()
      ? `/dashboard/ai-studio?url=${encodeURIComponent(quickUrl.trim())}`
      : "/dashboard/ai-studio";
    router.push(target);
  }

  if (loading) {
    return (
      <main className="p-6 sm:p-8 flex-1 text-xs cos-muted cos-mono">
        Loading workspace...
      </main>
    );
  }

  if (authRequired) {
    return (
      <main className="p-6 sm:p-8 flex-1 flex items-center justify-center">
        <div className="max-w-md w-full cos-panel rounded-xl p-7 text-center space-y-4">
          <h1 className="text-2xl font-bold cos-tight">Sign in required.</h1>
          <p className="text-sm cos-muted">
            Your clips, projects, and quota are private to your account.
          </p>
          <div className="pt-2 flex justify-center gap-2.5">
            <Link href="/login" className="cos-btn-primary text-xs font-semibold px-5 py-2.5 rounded-lg">
              Log in
            </Link>
            <Link href="/signup" className="cos-panel-2 text-xs font-medium px-5 py-2.5 rounded-lg hover:opacity-85">
              Create account
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const m = data?.metrics || {
    totalVideosProcessed: 0,
    totalClipsGenerated: 0,
    monthlyUsageMinutes: 0,
    remainingMinutes: 0,
  };

  const totalQuota = Math.max(1, Number(m.monthlyUsageMinutes || 0) + Number(m.remainingMinutes || 0));
  const usedPct = Math.min(100, Math.round((Number(m.monthlyUsageMinutes || 0) / totalQuota) * 100));

  return (
    <main className="p-5 sm:p-8 space-y-6 flex-1 max-w-6xl w-full mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold cos-tight">Overview.</h1>
          <p className="text-sm cos-muted mt-1">
            Plan: <span className="uppercase cos-mono font-medium" style={{ color: "var(--text)" }}>{data?.plan || "unpaid"}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/clips" className="cos-panel px-3.5 py-2 rounded-lg text-xs font-medium hover:opacity-85">
            My Clips
          </Link>
          <Link href="/dashboard/ai-studio" className="cos-btn-primary px-3.5 py-2 rounded-lg text-xs font-semibold">
            New Clip Job →
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="cos-panel rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs cos-muted">
            <span>Minutes used</span>
            <span className="cos-mono text-[11px] uppercase">{data?.plan || "plan"}</span>
          </div>
          <div className="text-2xl font-bold cos-mono cos-tight">
            {m.monthlyUsageMinutes} / {totalQuota}m
          </div>
          <div className="w-full h-1.5 rounded-full cos-panel-2 overflow-hidden">
            <div className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${usedPct}%` }} />
          </div>
        </div>

        <div className="cos-panel rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs cos-muted">
            <span>Clips generated</span>
            <span className="cos-mono text-[11px] text-emerald-400">READY</span>
          </div>
          <div className="text-2xl font-bold cos-mono cos-tight">{m.totalClipsGenerated} clips</div>
          <p className="text-xs cos-muted">Auto-delete: 24h downloaded / 72h idle</p>
        </div>

        <div className="cos-panel rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs cos-muted">
            <span>Videos processed</span>
            <span className="cos-mono text-[11px]">{data?.activeJobs?.length || 0} active</span>
          </div>
          <div className="text-2xl font-bold cos-mono cos-tight">{m.totalVideosProcessed}</div>
          <p className="text-xs cos-muted">Remaining quota: {m.remainingMinutes} min</p>
        </div>
      </section>

      {/* Quick Launch Bar */}
      <form
        onSubmit={handleQuickGenerate}
        className="cos-panel rounded-xl p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3"
      >
        <input
          type="text"
          value={quickUrl}
          onChange={(e) => setQuickUrl(e.target.value)}
          placeholder="Paste YouTube URL to generate viral reels..."
          className="flex-1 cos-panel-2 rounded-lg px-3.5 py-2.5 text-sm cos-mono focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
        <button type="submit" className="px-5 py-2.5 rounded-lg cos-btn-primary text-xs font-semibold shrink-0">
          Generate Reels ↵
        </button>
      </form>

      {/* Recent Projects & Active Queue */}
      <section className="grid lg:grid-cols-2 gap-5">
        <div className="cos-panel rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Recent projects</h2>
            <Link href="/dashboard/projects" className="text-xs cos-mono cos-muted hover:underline">
              View all →
            </Link>
          </div>
          {!data?.recentProjects?.length ? (
            <p className="text-xs cos-muted py-3">
              No projects yet. Paste a link above or open AI Studio to create your first reel batch.
            </p>
          ) : (
            <div className="divide-y" style={{ borderColor: "var(--border)" }}>
              {data.recentProjects.map((p: any) => (
                <div key={p._id} className="flex items-center justify-between py-2.5 gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{p.title}</div>
                    <div className="text-xs cos-muted cos-mono">
                      {p.folder || "General"} · {p.status}
                    </div>
                  </div>
                  <Link
                    href={`/dashboard/ai-studio?projectId=${p._id}`}
                    className="text-xs cos-mono text-emerald-400 hover:underline shrink-0"
                  >
                    Open →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="cos-panel rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Live queue</h2>
            <span className="cos-mono text-[11px] cos-muted">EC2 worker</span>
          </div>
          {!data?.activeJobs?.length ? (
            <div className="text-xs cos-mono cos-muted cos-panel-2 rounded-lg p-4">
              Idle. Queue a video in AI Studio to track real-time render progress here.
            </div>
          ) : (
            <div className="space-y-3">
              {data.activeJobs.map((j: any) => (
                <div key={j.jobId} className="cos-panel-2 rounded-lg p-3 text-xs cos-mono space-y-2">
                  <div className="flex justify-between">
                    <span>{j.type}</span>
                    <span className="text-emerald-400">
                      {j.stage} ({j.progressPct || 0}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                    <div className="h-full bg-emerald-500" style={{ width: `${j.progressPct || 5}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
