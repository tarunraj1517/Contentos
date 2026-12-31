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

  const members = data?.team?.members || [];
  const canUseTeam = Boolean(data?.canUseTeam);

  return (
    <main className="p-6 md:p-8 max-w-5xl w-full space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">Team & Workspace</h1>
        <p className="text-sm text-[#8F98AD] mt-1">
          Collaborate with video editors, producers, and clients under role-based permissions.
        </p>
      </div>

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
          Loading workspace settings...
        </div>
      ) : (
        <>
          <div className="p-5 rounded-xl bg-[#141821] border border-[#232938] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#8F98AD]">Active Workspace</p>
              <h2 className="text-lg font-medium text-white mt-0.5">{data?.team?.name || "Creator Workspace"}</h2>
              <p className="text-xs text-[#8F98AD] mt-1">
                Current plan: <span className="text-white uppercase font-mono">{data?.plan || "free"}</span> · Seat
                limit: <span className="text-white font-mono">{data?.maxSeats ?? 1}</span>
              </p>
            </div>
            {!canUseTeam && (
              <Link
                href="/dashboard/billing"
                className="px-4 py-2 rounded-md bg-[#1D4ED8] hover:bg-[#1E40AF] text-sm font-medium text-white text-center"
              >
                Upgrade to Pro / Agency
              </Link>
            )}
          </div>

          <form onSubmit={handleInvite} className="p-5 rounded-xl bg-[#141821] border border-[#232938] space-y-4">
            <h2 className="text-sm font-medium text-white uppercase tracking-wider">Invite Team Member</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#8F98AD] mb-1.5">TEAMMATE EMAIL</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={!canUseTeam}
                  placeholder="editor@studio.com"
                  required
                  className="w-full px-3 py-2 rounded-md bg-[#0D0F14] border border-[#232938] text-sm text-white disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-xs text-[#8F98AD] mb-1.5">ROLE</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  disabled={!canUseTeam}
                  className="w-full px-3 py-2 rounded-md bg-[#0D0F14] border border-[#232938] text-sm text-white disabled:opacity-50"
                >
                  <option value="admin">Admin</option>
                  <option value="editor">Editor</option>
                  <option value="viewer">Viewer</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={!canUseTeam || inviting}
              className="px-4 py-2 rounded-md bg-[#1D4ED8] hover:bg-[#1E40AF] text-sm font-medium text-white disabled:opacity-40"
            >
              {inviting ? "Sending Invite..." : "Send Workspace Invite"}
            </button>
          </form>

          <section className="p-5 rounded-xl bg-[#141821] border border-[#232938] space-y-3">
            <h2 className="text-sm font-medium text-white uppercase tracking-wider">
              Workspace Members ({members.length})
            </h2>
            <div className="divide-y divide-[#232938]">
              {members.map((m: any) => (
                <div key={m.email} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm text-white truncate">{m.email}</p>
                    <p className="text-xs text-[#8F98AD] capitalize">{m.status || "active"}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-[#0D0F14] border border-[#232938] text-xs uppercase font-mono text-[#C5CCD9]">
                    {m.role}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
