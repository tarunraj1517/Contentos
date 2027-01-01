"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "../../lib/api";
import { ThemeToggle } from "../../components/ThemeToggle";
import { SiteFooter } from "../../components/SiteFooter";

export default function AdminControlCentrePage() {
  const [overview, setOverview] = useState<any>(null);
  const [errorsList, setErrorsList] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [tab, setTab] = useState<"errors" | "users" | "jobs">("errors");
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
      setNotice("User plan updated.");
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
      <div className="min-h-screen flex flex-col">
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full p-6 rounded-xl cos-panel space-y-4">
            <p className="text-xs cos-mono uppercase tracking-widest text-red-400">403 Restricted</p>
            <h1 className="text-xl font-bold cos-tight">Admin Access Required.</h1>
            <p className="text-sm cos-muted">
              This Control Centre is accessible only to accounts with the{" "}
              <code className="cos-mono">admin</code> role.
            </p>
            <Link href="/dashboard" className="inline-block px-4 py-2 rounded-lg cos-btn-primary text-xs font-semibold">
              Return to Workspace →
            </Link>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bg) 88%, transparent)",
          borderColor: "var(--border)",
        }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link href="/" className="flex items-center gap-2 font-semibold text-sm tracking-tight">
              <span className="w-6 h-6 rounded cos-btn-primary cos-mono text-[11px] font-bold flex items-center justify-center">
                C/
              </span>
              <span>ContentOS</span>
            </Link>
            <span className="text-xs cos-muted">/</span>
            <span className="px-2 py-0.5 rounded cos-panel-2 cos-mono text-[10px] uppercase text-red-400">
              admin
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle variant="workspace" />
            <Link href="/dashboard" className="px-3 py-1.5 rounded-md cos-panel cos-mono text-[11px] cos-muted">
              Workspace
            </Link>
            <button
              type="button"
              onClick={() => loadAll(search)}
              className="px-3.5 py-1.5 rounded-md cos-btn-primary text-xs font-semibold"
            >
              Refresh
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-9 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold cos-tight">Admin Control.</h1>
            <p className="text-sm cos-muted mt-1">
              Infrastructure health, live error triage, user plans, and EC2 queue.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 cos-mono text-[11px]">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg cos-panel">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Render API
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg cos-panel">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              EC2 ap-south-1
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg cos-panel">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              S3 eu-north-1
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg cos-panel">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  overview?.dbState === 1 ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              MongoDB
            </span>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400">
            {error}
          </div>
        )}
        {notice && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400">
            {notice}
          </div>
        )}

        {loading ? (
          <div className="p-6 rounded-xl cos-panel text-xs cos-muted cos-mono">
            Loading Admin telemetry...
          </div>
        ) : (
          <>
            <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
              {[
                { label: "Total Users", value: overview?.totalUsers ?? 0 },
                { label: "Paid Active", value: overview?.paidUsers ?? 0 },
                { label: "Active Projects", value: overview?.activeProjects ?? 0 },
                { label: "Open Errors", value: overview?.unresolvedErrors ?? 0, danger: (overview?.unresolvedErrors ?? 0) > 0 },
                { label: "Database", value: overview?.dbState === 1 ? "HEALTHY" : "DEGRADED", ok: overview?.dbState === 1 },
              ].map((card) => (
                <div key={card.label} className="cos-panel rounded-xl p-4">
                  <span className="cos-mono text-[10px] uppercase tracking-wider cos-muted">{card.label}</span>
                  <p
                    className={`cos-mono text-2xl font-semibold mt-2 ${
                      card.danger ? "text-red-400" : card.ok ? "text-emerald-500" : ""
                    }`}
                  >
                    {card.value}
                  </p>
                </div>
              ))}
            </section>

            {/* Section Tabs */}
            <div className="inline-flex p-0.5 rounded-lg cos-panel">
              <button
                type="button"
                onClick={() => setTab("errors")}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium ${
                  tab === "errors" ? "cos-btn-primary" : "cos-muted"
                }`}
              >
                Error Triage ({overview?.unresolvedErrors ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setTab("users")}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium ${
                  tab === "users" ? "cos-btn-primary" : "cos-muted"
                }`}
              >
                Users & Plans ({users.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("jobs")}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium ${
                  tab === "jobs" ? "cos-btn-primary" : "cos-muted"
                }`}
              >
                Worker Queue ({jobs.length})
              </button>
            </div>

            {tab === "errors" && (
              <section className="cos-panel rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b" style={{ borderColor: "var(--border)" }}>
                  <h2 className="text-sm font-semibold">Live Technical Error Monitor</h2>
                  <p className="text-xs cos-muted mt-0.5">
                    Internal stack traces route here while creators see clean English notices.
                  </p>
                </div>
                <div className="p-4 space-y-3">
                  {errorsList.length === 0 ? (
                    <p className="p-6 text-center text-xs cos-muted">All clear — no technical errors recorded.</p>
                  ) : (
                    errorsList.map((ev) => (
                      <div
                        key={ev._id}
                        className={`p-4 rounded-xl border space-y-2 ${ev.resolved ? "cos-panel-2 opacity-65" : "cos-panel"}`}
                        style={{ borderColor: ev.resolved ? "var(--border)" : "rgba(239,68,68,0.35)" }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded cos-mono text-[10px] uppercase ${
                                ev.resolved ? "cos-panel cos-muted" : "bg-red-500/15 text-red-400"
                              }`}
                            >
                              {ev.source} · {ev.statusCode}
                            </span>
                            <span className="cos-mono font-medium">
                              {ev.method} {ev.route || "—"}
                            </span>
                            {ev.userEmail && <span className="cos-muted">({ev.userEmail})</span>}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="cos-mono text-[11px] cos-muted">
                              {ev.createdAt ? new Date(ev.createdAt).toLocaleString() : ""}
                            </span>
                            {!ev.resolved ? (
                              <button
                                type="button"
                                onClick={() => handleResolveError(ev._id)}
                                className="px-2.5 py-1 rounded-md bg-emerald-500/15 text-emerald-400 cos-mono text-[11px]"
                              >
                                Resolve
                              </button>
                            ) : (
                              <span className="cos-mono text-[11px] text-emerald-500">RESOLVED</span>
                            )}
                          </div>
                        </div>
                        <p className="cos-mono text-xs text-red-400 break-words">{ev.technicalMessage}</p>
                        {ev.userMessage && (
                          <p className="text-xs cos-muted">Shown to user: &ldquo;{ev.userMessage}&rdquo;</p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </section>
            )}

            {tab === "users" && (
              <section className="cos-panel rounded-xl overflow-hidden">
                <div
                  className="px-5 py-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  style={{ borderColor: "var(--border)" }}
                >
                  <h2 className="text-sm font-semibold">User Management</h2>
                  <div className="flex gap-2">
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Filter by email or name..."
                      className="px-3 py-1.5 rounded-lg cos-panel-2 text-xs w-full sm:w-60 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => loadAll(search)}
                      className="px-3 py-1.5 rounded-lg cos-btn-primary text-xs font-semibold"
                    >
                      Search
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr
                        className="border-b cos-mono text-[10px] uppercase tracking-wider cos-muted"
                        style={{ borderColor: "var(--border)" }}
                      >
                        <th className="py-3 px-5 font-medium">User</th>
                        <th className="py-3 px-4 font-medium">Plan</th>
                        <th className="py-3 px-4 font-medium">Status</th>
                        <th className="py-3 px-5 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => (
                        <tr
                          key={u._id}
                          className="border-b last:border-b-0"
                          style={{ borderColor: "var(--border)" }}
                        >
                          <td className="py-3.5 px-5">
                            <p className="font-medium">{u.name || "Unnamed"}</p>
                            <p className="cos-muted">{u.email}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <select
                              value={u.plan || "free"}
                              onChange={(e) => handlePlanChange(u._id, e.target.value)}
                              className="px-2.5 py-1 rounded-md cos-panel-2 cos-mono text-[11px] uppercase"
                            >
                              <option value="free">Unpaid</option>
                              <option value="creator">Creator</option>
                              <option value="pro">Pro</option>
                              <option value="agency">Agency</option>
                            </select>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`cos-mono text-[11px] ${
                                u.isSuspended ? "text-red-400" : "text-emerald-500"
                              }`}
                            >
                              {u.isSuspended ? "SUSPENDED" : "ACTIVE"}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <button
                              type="button"
                              onClick={() => handleSuspendToggle(u._id, Boolean(u.isSuspended))}
                              className="px-2.5 py-1 rounded-md cos-panel-2 cos-mono text-[11px] hover:opacity-80"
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
            )}

            {tab === "jobs" && (
              <section className="cos-panel rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b" style={{ borderColor: "var(--border)" }}>
                  <h2 className="text-sm font-semibold">EC2 Worker Queue</h2>
                  <p className="text-xs cos-muted mt-0.5">FFmpeg + Faster-Whisper jobs running on ap-south-1.</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr
                        className="border-b cos-mono text-[10px] uppercase tracking-wider cos-muted"
                        style={{ borderColor: "var(--border)" }}
                      >
                        <th className="py-3 px-5 font-medium">Job</th>
                        <th className="py-3 px-4 font-medium">Type</th>
                        <th className="py-3 px-4 font-medium">Status</th>
                        <th className="py-3 px-5 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {jobs.map((j) => (
                        <tr
                          key={j._id}
                          className="border-b last:border-b-0"
                          style={{ borderColor: "var(--border)" }}
                        >
                          <td className="py-3.5 px-5">
                            <p className="cos-mono">{j._id}</p>
                            {j.error && <p className="cos-mono text-[11px] text-red-400 mt-0.5">{j.error}</p>}
                          </td>
                          <td className="py-3.5 px-4 cos-mono cos-muted">{j.type}</td>
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded cos-panel-2 cos-mono text-[10px] uppercase">
                              {j.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            {j.status === "failed" ? (
                              <button
                                type="button"
                                onClick={() => handleRetryJob(j._id)}
                                className="px-2.5 py-1 rounded-md cos-btn-primary cos-mono text-[11px] font-semibold"
                              >
                                Retry →
                              </button>
                            ) : (
                              <span className="cos-mono cos-muted">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
