"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "../../lib/api";

export default function DashboardOverviewPage() {
  const [data, setData] = useState<any>(null);
  const [authRequired, setAuthRequired] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.overview
      .get()
      .then((res) => setData(res))
      .catch((err) => {
        if (err.status === 401) setAuthRequired(true);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <main className="p-8 bg-[#0D0F14] flex-1 text-sm text-[#8F98AD] font-mono">
        Loading workspace...
      </main>
    );
  }

  if (authRequired) {
    return (
      <main className="p-8 bg-[#0D0F14] flex-1 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#141821] border border-[#232938] rounded-xl p-8 text-center">
          <h1 className="text-xl font-semibold">Sign in to access your workspace</h1>
          <p className="text-sm text-[#8F98AD] mt-2">
            Your projects, AI clips, and usage limits are private to your account.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/login" className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium px-5 py-2.5 rounded-md">
              Log in
            </Link>
            <Link href="/signup" className="border border-[#232938] hover:bg-[#1A202E] text-sm font-medium px-5 py-2.5 rounded-md">
              Create Account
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
    remainingMinutes: 30,
  };

  const cards = [
    { label: "Videos Processed", value: String(m.totalVideosProcessed) },
    { label: "Clips Generated", value: String(m.totalClipsGenerated) },
    { label: "This Month Usage", value: `${m.monthlyUsageMinutes} min` },
    { label: "Remaining Minutes", value: `${m.remainingMinutes} min` },
  ];

  return (
    <main className="p-8 space-y-8 bg-[#0D0F14] flex-1">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Creator Workspace</h1>
          <p className="text-sm text-[#8F98AD] mt-1">
            Plan: <span className="uppercase font-mono text-[#F3F4F6]">{data?.plan || "free"}</span>
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/dashboard/projects"
            className="border border-[#232938] bg-[#141821] hover:bg-[#1A202E] text-sm font-medium px-4 py-2 rounded-md"
          >
            + New Project
          </Link>
          <Link
            href="/dashboard/ai-studio"
            className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium px-4 py-2 rounded-md"
          >
            Open AI Studio
          </Link>
        </div>
      </div>

      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-[#141821] border border-[#232938] rounded-lg p-5">
            <div className="text-xs font-mono uppercase tracking-wider text-[#8F98AD]">{c.label}</div>
            <div className="text-2xl font-semibold mt-2">{c.value}</div>
          </div>
        ))}
      </section>

      <section className="grid lg:grid-cols-2 gap-6">
        <div className="bg-[#141821] border border-[#232938] rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">Recent Projects</h2>
            <Link href="/dashboard/projects" className="text-xs font-mono text-[#93C5FD] hover:underline">
              View all
            </Link>
          </div>
          {!data?.recentProjects?.length ? (
            <p className="text-xs text-[#8F98AD] py-4">
              No projects yet. Create your first project to upload a video or paste a YouTube URL.
            </p>
          ) : (
            <div className="space-y-3 text-sm">
              {data.recentProjects.map((p: any) => (
                <div key={p._id} className="flex items-center justify-between py-2 border-b border-[#232938] last:border-0">
                  <div>
                    <div className="font-medium">{p.title}</div>
                    <div className="text-xs text-[#8F98AD]">
                      {p.folder} • Status: <span className="font-mono">{p.status}</span>
                    </div>
                  </div>
                  <Link
                    href={`/dashboard/ai-studio?projectId=${p._id}`}
                    className="text-xs font-mono text-[#93C5FD] hover:underline"
                  >
                    Open Studio
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#141821] border border-[#232938] rounded-lg p-5">
          <h2 className="text-sm font-semibold mb-4">Live Processing Queue</h2>
          {!data?.activeJobs?.length ? (
            <div className="text-xs font-mono text-[#8F98AD] bg-[#0D0F14] border border-[#232938] rounded p-4">
              No active jobs running. Queue a video in AI Studio to track real-time EC2 worker progress here.
            </div>
          ) : (
            <div className="space-y-3">
              {data.activeJobs.map((j: any) => (
                <div key={j.jobId} className="bg-[#0D0F14] border border-[#232938] rounded p-3 text-xs font-mono">
                  <div className="flex justify-between">
                    <span className="text-[#F3F4F6]">{j.type}</span>
                    <span className="text-[#93C5FD]">{j.stage} ({j.progressPct || 0}%)</span>
                  </div>
                  <div className="mt-2 h-1.5 bg-[#232938] rounded overflow-hidden">
                    <div className="h-full bg-[#1D4ED8]" style={{ width: `${j.progressPct || 5}%` }} />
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
