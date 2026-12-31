"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "../../lib/api";
import { ThemeToggle } from "../../components/ThemeToggle";

export default function AdminControlCentrePage() {
  const [overview, setOverview] = useState<any>(null);
  const [errorsList, setErrorsList] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadAll(q = "") {
    setLoading(true);
    setError("");
    try {
      const [ov, errs, usr, jb] = await Promise.all([
        api.admin.overview(),
        api.admin.errors(false),
        api.admin.users(q),
        api.admin.jobs(),
      ]);
      setOverview(ov);
      setErrorsList(errs.errors || []);
      setUsers(usr.users || []);
      setJobs(jb.jobs || []);
      setForbidden(false);
    } catch (err: any) {
      if (err.status === 401 || err.status === 403) {
        setForbidden(true);
      } else {
        setError(err.message || "Unable to load Admin Control Centre.");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleResolveError(id: string) {
    try {
      await api.admin.resolveError(id);
      setErrorsList((prev) => prev.map((e) => (e._id === id ? { ...e, resolved: true } : e)));
      setOverview((prev: any) =>
        prev ? { ...prev, unresolvedErrors: Math.max(0, (prev.unresolvedErrors || 1) - 1) } : prev
      );
      setNotice("Error marked as resolved.");
    } catch (err: any) {
      setError(err.message || "Could not update error status.");
    }
  }

  async function handlePlanChange(userId: string, plan: string) {
    try {
      await api.admin.updateUser(userId, { plan });
      setUsers((prev) => prev.map((u) => (u._id === userId ? { ...u, plan } : u)));
      setNotice("User plan updated and logged.");
    } catch (err: any) {
      setError(err.message || "Failed to update user plan.");
    }
  }

  async function handleSuspendToggle(userId: string, current: boolean) {
    try {
      await api.admin.updateUser(userId, { isSuspended: !current });
      setUsers((prev) => prev.map((u) => (u._id === userId ? { ...u, isSuspended: !current } : u)));
      setNotice(!current ? "User suspended." : "User unsuspended.");
    } catch (err: any) {
      setError(err.message || "Failed to update account status.");
    }
  }

  async function handleRetryJob(jobId: string) {
    try {
      await api.admin.retryJob(jobId);
      setJobs((prev) => prev.map((j) => (j._id === jobId ? { ...j, status: "pending", error: "" } : j)));
      setNotice("Job re-queued for worker pickup.");
    } catch (err: any) {
      setError(err.message || "Failed to retry job.");
    }
  }

  if (forbidden) {
    return (
      <div className="cos-workspace min-h-screen bg-[#0D0F14] text-[#F3F4F6] flex items-center justify-center p-6">
        <div className="max-w-md w-full p-6 rounded-xl bg-[#141821] border border-[#232938] space-y-4">
          <p className="text-xs font-mono uppercase tracking-widest text-red-400">403 Restricted</p>
          <h1 className="text-xl font-semibold text-white">Admin Access Required</h1>
          <p className="text-sm text-[#8F98AD]">
            This Control Centre is isolated from the Creator Workspace and accessible only to accounts with the{" "}
            <code className="text-white">admin</code> role.
          </p>
          <Link
            href="/dashboard"
            className="inline-block px-4 py-2 rounded-md bg-[#1D4ED8] text-sm font-medium text-white cos-keep-white"
          >
            Return to Creator Workspace
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="cos-workspace min-h-screen bg-[#0D0F14] text-[#F3F4F6]">
      <header className="h-14 px-6 border-b border-[#232938] bg-[#11141C] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-sm tracking-tight text-white">CONTENTOS</span>
          <span className="px-2 py-0.5 rounded bg-red-500/15 border border-red-500/30 text-[10px] font-mono uppercase text-red-300">
            Admin Control Centre
          </span>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle variant="workspace" />
          <Link href="/dashboard" className="text-xs text-[#8F98AD] hover:text-white">
            Back to Workspace
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6 md:p-8 space-y-8">
        {error && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">{error}</div>
        )}
        {notice && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-300">
            {notice}
          </div>
        )}

        {loading ? (
          <div className="p-6 rounded-xl bg-[#141821] border border-[#232938] text-sm text-[#8F98AD]">
            Loading Admin telemetry...
          </div>
        ) : (
          <>
            {/* KPI Row */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { label: "Total Users", value: overview?.totalUsers ?? 0 },
                { label: "Paid Subscribers", value: overview?.paidUsers ?? 0 },
                { label: "Active Projects", value: overview?.activeProjects ?? 0 },
                { label: "Open Errors", value: overview?.unresolvedErrors ?? 0 },
                { label: "Database", value: overview?.dbState === 1 ? "HEALTHY" : "DEGRADED" },
              ].map((card) => (
                <div key={card.label} className="p-5 rounded-xl bg-[#141821] border border-[#232938]">
                  <p className="text-xs uppercase tracking-wider text-[#8F98AD]">{card.label}</p>
                  <p className="text-2xl font-semibold text-white mt-2 font-mono">{card.value}</p>
                </div>
              ))}
            </div>

            {/* Live Technical Error Monitor (Admin Only) */}
            <section className="p-5 rounded-xl bg-[#141821] border border-[#232938] space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-medium text-white uppercase tracking-wider">
                    Live Technical Error Monitor
                  </h2>
                  <p className="text-xs text-[#8F98AD] mt-0.5">
                    All API, EC2 worker, billing, and client errors are routed here while users see clean English notices.
                  </p>
                </div>
                <button
                  onClick={() => loadAll(search)}
                  className="px-3 py-1.5 rounded-md bg-[#0D0F14] border border-[#232938] text-xs text-[#C5CCD9] hover:text-white"
                >
                  Refresh
                </button>
              </div>

              {errorsList.length === 0 ? (
                <p className="text-sm text-[#8F98AD]">No technical errors recorded.</p>
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                  {errorsList.map((ev) => (
                    <div
                      key={ev._id}
                      className={`p-3.5 rounded-lg border text-xs space-y-1.5 ${
                        ev.resolved
                          ? "bg-[#0D0F14]/50 border-[#232938] opacity-65"
                          : "bg-[#0D0F14] border-red-500/30"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-red-500/15 text-red-300 font-mono uppercase text-[10px]">
                            {ev.source} · {ev.statusCode}
                          </span>
                          <span className="font-mono text-[#C5CCD9]">
                            {ev.method} {ev.route || "—"}
                          </span>
                          {ev.userEmail && <span className="text-[#8F98AD]">({ev.userEmail})</span>}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[#8F98AD]">
                            {ev.createdAt ? new Date(ev.createdAt).toLocaleString() : ""}
                          </span>
                          {!ev.resolved ? (
                            <button
                              onClick={() => handleResolveError(ev._id)}
                              className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300"
                            >
                              Resolve
                            </button>
                          ) : (
                            <span className="text-emerald-400 font-mono">RESOLVED</span>
                          )}
                        </div>
                      </div>
                      <p className="font-mono text-red-300 break-words">{ev.technicalMessage}</p>
                      {ev.userMessage && (
                        <p className="text-[#8F98AD]">Shown to user: &ldquo;{ev.userMessage}&rdquo;</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* User Management */}
            <section className="p-5 rounded-xl bg-[#141821] border border-[#232938] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-sm font-medium text-white uppercase tracking-wider">User Management</h2>
                <div className="flex gap-2">
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter by email or name..."
                    className="px-3 py-1.5 rounded-md bg-[#0D0F14] border border-[#232938] text-xs text-white"
                  />
                  <button
                    onClick={() => loadAll(search)}
                    className="px-3 py-1.5 rounded-md bg-[#1D4ED8] text-xs font-medium text-white cos-keep-white"
                  >
                    Search
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#232938] text-[#8F98AD] uppercase">
                      <th className="py-2 pr-4">User</th>
                      <th className="py-2 pr-4">Plan</th>
                      <th className="py-2 pr-4">Minutes Used</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#232938]">
                    {users.map((u) => (
                      <tr key={u._id}>
                        <td className="py-3 pr-4">
                          <p className="text-white font-medium">{u.name}</p>
                          <p className="text-[#8F98AD]">{u.email}</p>
                        </td>
                        <td className="py-3 pr-4">
                          <select
                            value={u.plan || "free"}
                            onChange={(e) => handlePlanChange(u._id, e.target.value)}
                            className="px-2 py-1 rounded bg-[#0D0F14] border border-[#232938] text-xs text-white"
                          >
                            <option value="free">Free</option>
                            <option value="creator">Creator</option>
                            <option value="pro">Pro</option>
                            <option value="agency">Agency</option>
                          </select>
                        </td>
                        <td className="py-3 pr-4 font-mono text-[#C5CCD9]">
                          {u.processingMinutesUsedMonth || 0} min
                        </td>
                        <td className="py-3">
                          <button
                            onClick={() => handleSuspendToggle(u._id, Boolean(u.isSuspended))}
                            className={`px-2.5 py-1 rounded border text-xs ${
                              u.isSuspended
                                ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                                : "bg-red-500/10 border-red-500/30 text-red-300"
                            }`}
                          >
                            {u.isSuspended ? "Unsuspend" : "Suspend"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Job Queue Monitor */}
            <section className="p-5 rounded-xl bg-[#141821] border border-[#232938] space-y-4">
              <h2 className="text-sm font-medium text-white uppercase tracking-wider">Recent Processing Queue</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#232938] text-[#8F98AD] uppercase">
                      <th className="py-2 pr-4">Job ID</th>
                      <th className="py-2 pr-4">Type</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 pr-4">Technical Error</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#232938]">
                    {jobs.map((j) => (
                      <tr key={j._id}>
                        <td className="py-2.5 pr-4 font-mono text-[#C5CCD9]">{j.jobId || j._id}</td>
                        <td className="py-2.5 pr-4 text-white">{j.type}</td>
                        <td className="py-2.5 pr-4 uppercase font-mono text-[#C5CCD9]">{j.status}</td>
                        <td className="py-2.5 pr-4 text-red-300 max-w-xs truncate">{j.error || "—"}</td>
                        <td className="py-2.5">
                          {j.status === "failed" && (
                            <button
                              onClick={() => handleRetryJob(j._id)}
                              className="px-2.5 py-1 rounded bg-[#1D4ED8] text-white cos-keep-white text-xs"
                            >
                              Retry
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
