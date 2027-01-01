"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "../../../lib/api";

export default function TeamWorkspacePage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("editor");
  const [inviting, setInviting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadTeam() {
    setLoading(true);
    try {
      const res = await api.workspace.team();
      setData(res);
    } catch (err: any) {
      setError(err.message || "Failed to load team workspace.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTeam();
  }, []);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setInviting(true);
    setError("");
    setNotice("");
    try {
      await api.workspace.inviteMember({ email: email.trim(), role });
      setEmail("");
      setNotice("Invitation added to workspace.");
      await loadTeam();
    } catch (err: any) {
      setError(err.message || "Failed to invite member.");
    } finally {
      setInviting(false);
    }
  }

  const members: any[] = data?.team?.members || [];
  const maxSeats = data?.maxSeats ?? 1;
  const canUseTeam = Boolean(data?.canUseTeam);
  const seatPct = Math.min(100, Math.round((members.length / Math.max(1, maxSeats)) * 100));

  return (
    <main className="p-5 sm:p-8 max-w-5xl w-full mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold cos-tight">Team Members.</h1>
        <p className="text-sm cos-muted mt-1">
          Collaborate with editors, producers, and clients under role-based permissions.
        </p>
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
          Loading workspace settings...
        </div>
      ) : (
        <>
          <section className="cos-panel rounded-xl p-5 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="cos-mono text-[11px] uppercase tracking-wider cos-muted">Active Workspace</span>
                  <span className="px-2 py-0.5 rounded cos-panel-2 cos-mono text-[10px] uppercase text-emerald-500">
                    {data?.plan || "unpaid"}
                  </span>
                </div>
                <h2 className="text-lg font-bold cos-tight mt-0.5">
                  {data?.team?.name || "Creator Workspace"}
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-left sm:text-right">
                  <p className="cos-mono text-sm font-semibold">
                    {members.length} / {maxSeats} seats
                  </p>
                  <p className="text-xs cos-muted">
                    {Math.max(0, maxSeats - members.length)} available
                  </p>
                </div>
                {!canUseTeam && (
                  <Link
                    href="/dashboard/billing"
                    className="px-3.5 py-2 rounded-lg cos-btn-primary text-xs font-semibold shrink-0"
                  >
                    Upgrade →
                  </Link>
                )}
              </div>
            </div>

            <div className="h-2 rounded-full overflow-hidden cos-panel-2">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${seatPct}%`, backgroundColor: "var(--inv-bg)" }}
              />
            </div>
          </section>

          <form onSubmit={handleInvite} className="cos-panel rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Invite Teammate</h2>
              <span className="cos-mono text-[11px] cos-muted">Role-based access</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-6 space-y-1.5">
                <label className="block cos-mono text-[11px] uppercase tracking-wider cos-muted">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={!canUseTeam}
                  placeholder="editor@studio.in"
                  required
                  className="w-full px-3 py-2 rounded-lg cos-panel-2 text-sm disabled:opacity-50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
              <div className="sm:col-span-3 space-y-1.5">
                <label className="block cos-mono text-[11px] uppercase tracking-wider cos-muted">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  disabled={!canUseTeam}
                  className="w-full px-3 py-2 rounded-lg cos-panel-2 text-sm disabled:opacity-50"
                >
                  <option value="editor">Editor</option>
                  <option value="admin">Admin</option>
                  <option value="viewer">Viewer</option>
                </select>
              </div>
              <div className="sm:col-span-3 flex items-end">
                <button
                  type="submit"
                  disabled={!canUseTeam || inviting}
                  className="w-full py-2 px-4 rounded-lg cos-btn-primary text-xs font-semibold h-[38px] disabled:opacity-45"
                >
                  {inviting ? "Sending..." : "Send Invite →"}
                </button>
              </div>
            </div>
          </form>

          <section className="cos-panel rounded-xl overflow-hidden">
            <div
              className="px-5 py-4 border-b flex items-center justify-between"
              style={{ borderColor: "var(--border)" }}
            >
              <h2 className="text-sm font-semibold">Workspace Members</h2>
              <span className="cos-mono text-xs cos-muted">{members.length} members</span>
            </div>

            <div>
              {members.map((m) => (
                <div
                  key={m.email}
                  className="px-5 py-4 border-b last:border-b-0 flex items-center justify-between gap-4"
                  style={{ borderColor: "var(--border)" }}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{m.email}</p>
                    <p className="text-xs cos-muted capitalize">{m.status || "active"}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded cos-panel-2 cos-mono text-[11px] uppercase cos-muted">
                    {m.role}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="cos-panel rounded-xl p-4 space-y-1">
              <span className="cos-mono text-[11px] uppercase tracking-wider">Admin</span>
              <p className="text-xs cos-muted">Manage billing, Brand Kit, team seats, and all projects.</p>
            </div>
            <div className="cos-panel rounded-xl p-4 space-y-1">
              <span className="cos-mono text-[11px] uppercase tracking-wider">Editor</span>
              <p className="text-xs cos-muted">Upload videos, generate AI clips, edit captions, and export.</p>
            </div>
            <div className="cos-panel rounded-xl p-4 space-y-1">
              <span className="cos-mono text-[11px] uppercase tracking-wider">Viewer</span>
              <p className="text-xs cos-muted">Preview clips, review post planner, and download exports.</p>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
