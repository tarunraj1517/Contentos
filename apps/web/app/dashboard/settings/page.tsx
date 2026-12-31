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
      .catch((err) => setError(err.message || "Unable to load your account settings."));
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setError("");
    setNotice("");
    try {
      const res = await api.auth.updateProfile({ name: name.trim(), currencyPreference: currency });
      setUser(res.user);
      setNotice("Profile settings saved.");
    } catch (err: any) {
      setError(err.message || "Could not save profile settings.");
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
      setNotice("Password updated successfully.");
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
    <main className="p-6 md:p-8 max-w-4xl w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">Account Settings</h1>
          <p className="text-sm text-[#8F98AD] mt-1">Manage your profile, currency preference, password, and session.</p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="px-4 py-2 rounded-md border border-red-500/40 bg-red-500/10 hover:bg-red-500/20 text-xs font-medium text-red-300 transition-colors"
        >
          {signingOut ? "Signing Out..." : "Sign Out"}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">{error}</div>
      )}
      {notice && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-300">
          {notice}
        </div>
      )}

      <form onSubmit={handleSaveProfile} className="p-5 rounded-xl bg-[#141821] border border-[#232938] space-y-4">
        <h2 className="text-sm font-medium text-white uppercase tracking-wider">Account Profile</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#8F98AD] mb-1.5">DISPLAY NAME</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              className="w-full px-3 py-2 rounded-md bg-[#0D0F14] border border-[#232938] text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-[#8F98AD] mb-1.5">EMAIL ADDRESS</label>
            <input
              value={user?.email || ""}
              disabled
              className="w-full px-3 py-2 rounded-md bg-[#0D0F14]/60 border border-[#232938] text-sm text-[#8F98AD]"
            />
          </div>
        </div>

        <div className="max-w-xs">
          <label className="block text-xs text-[#8F98AD] mb-1.5">PREFERRED CURRENCY</label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value === "USD" ? "USD" : "INR")}
            className="w-full px-3 py-2 rounded-md bg-[#0D0F14] border border-[#232938] text-sm text-white"
          >
            <option value="INR">₹ (INR)</option>
            <option value="USD">$ (USD)</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="px-4 py-2 rounded-md bg-[#1D4ED8] hover:bg-[#1E40AF] text-sm font-medium text-white cos-keep-white disabled:opacity-50"
        >
          {savingProfile ? "Saving..." : "Save Profile"}
        </button>
      </form>

      <form onSubmit={handleChangePassword} className="p-5 rounded-xl bg-[#141821] border border-[#232938] space-y-4">
        <h2 className="text-sm font-medium text-white uppercase tracking-wider">Password & Security</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#8F98AD] mb-1.5">CURRENT PASSWORD</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-md bg-[#0D0F14] border border-[#232938] text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-[#8F98AD] mb-1.5">NEW PASSWORD (MIN 8 CHARS)</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
              className="w-full px-3 py-2 rounded-md bg-[#0D0F14] border border-[#232938] text-sm text-white"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={savingPassword}
          className="px-4 py-2 rounded-md bg-[#1A202E] hover:bg-[#232938] border border-[#2E3648] text-sm font-medium text-white disabled:opacity-50"
        >
          {savingPassword ? "Updating..." : "Update Password"}
        </button>
      </form>

      <div className="p-5 rounded-xl bg-[#141821] border border-[#232938] flex flex-wrap items-center justify-between gap-4 text-xs text-[#8F98AD]">
        <div className="flex flex-wrap gap-4">
          <Link href="/privacy" className="hover:text-white">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-white">
            Terms of Service
          </Link>
          <Link href="/contact" className="hover:text-white">
            Contact Support
          </Link>
        </div>
        {user?.role === "admin" && (
          <Link
            href="/admin"
            className="px-3 py-1.5 rounded bg-[#1D4ED8]/20 border border-[#1D4ED8]/40 text-white font-mono"
          >
            Open Admin Control Centre
          </Link>
        )}
      </div>
    </main>
  );
}
