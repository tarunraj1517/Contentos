"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "../../../lib/api";

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api.auth
      .me()
      .then((res) => {
        setUser(res.user);
        setName(res.user?.name || "");
        setCurrency(res.user?.currencyPreference === "USD" ? "USD" : "INR");
      })
      .catch((err) => setError(err.message || "Unable to load account settings."));
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setError("");
    setNotice("");
    try {
      const res = await api.auth.updateProfile({ name: name.trim(), currencyPreference: currency });
      setUser(res.user);
      setNotice("Profile saved.");
    } catch (err: any) {
      setError(err.message || "Could not save profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setSavingPassword(true);
    setError("");
    setNotice("");
    try {
      await api.auth.changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setNotice("Password updated.");
    } catch (err: any) {
      setError(err.message || "Could not update password.");
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    await api.auth.logout().catch(() => {});
    router.push("/login");
  }

  return (
    <main className="p-5 sm:p-8 max-w-3xl w-full mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold cos-tight">Settings.</h1>
          <p className="text-sm cos-muted mt-1">Profile, currency, and security.</p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="px-3.5 py-2 rounded-lg border border-red-500/40 bg-red-500/10 hover:bg-red-500/20 text-xs font-medium text-red-400 transition-colors"
        >
          {signingOut ? "Signing out..." : "Sign out"}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400">{error}</div>
      )}
      {notice && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400">
          {notice}
        </div>
      )}

      <form onSubmit={handleSaveProfile} className="p-5 rounded-xl cos-panel space-y-4">
        <h2 className="text-xs font-semibold cos-mono uppercase tracking-wider cos-muted">Profile</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="set-name" className="block text-xs font-medium">
              Display name
            </label>
            <input
              id="set-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              className="w-full px-3 py-2 rounded-lg cos-panel-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="set-email" className="block text-xs font-medium">
              Email
            </label>
            <input
              id="set-email"
              value={user?.email || ""}
              disabled
              className="w-full px-3 py-2 rounded-lg cos-panel-2 text-sm cos-muted opacity-75"
            />
          </div>
        </div>

        <div className="max-w-xs space-y-1.5">
          <label htmlFor="set-currency" className="block text-xs font-medium">
            Preferred currency
          </label>
          <select
            id="set-currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value === "USD" ? "USD" : "INR")}
            className="w-full px-3 py-2 rounded-lg cos-panel-2 text-sm focus:outline-none"
          >
            <option value="INR">₹ (INR)</option>
            <option value="USD">$ (USD)</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="px-4 py-2 rounded-lg cos-btn-primary text-xs font-semibold disabled:opacity-50"
        >
          {savingProfile ? "Saving..." : "Save changes"}
        </button>
      </form>

      <form onSubmit={handleChangePassword} className="p-5 rounded-xl cos-panel space-y-4">
        <h2 className="text-xs font-semibold cos-mono uppercase tracking-wider cos-muted">Security</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="cur-pass" className="block text-xs font-medium">
              Current password
            </label>
            <input
              id="cur-pass"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-lg cos-panel-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="new-pass" className="block text-xs font-medium">
              New password
            </label>
            <input
              id="new-pass"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
              className="w-full px-3 py-2 rounded-lg cos-panel-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={savingPassword}
          className="px-4 py-2 rounded-lg cos-panel-2 text-xs font-semibold hover:opacity-85 disabled:opacity-50"
        >
          {savingPassword ? "Updating..." : "Update password"}
        </button>
      </form>

      <div className="p-4 rounded-xl cos-panel flex flex-wrap items-center justify-between gap-3 text-xs cos-muted">
        <div className="flex flex-wrap gap-4">
          <Link href="/privacy" className="hover:underline">
            Privacy
          </Link>
          <Link href="/terms" className="hover:underline">
            Terms
          </Link>
          <Link href="/contact" className="hover:underline">
            Support
          </Link>
        </div>
        {user?.role === "admin" && (
          <Link href="/admin" className="px-3 py-1.5 rounded-md cos-panel-2 cos-mono text-emerald-400">
            Admin Console →
          </Link>
        )}
      </div>
    </main>
  );
}
