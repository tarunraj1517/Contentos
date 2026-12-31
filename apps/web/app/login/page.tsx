"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, API_BASE } from "../../lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.auth.login({ email, password });
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F9F8F6] text-[#111318] flex flex-col justify-center px-4 py-12">
      <div className="max-w-md w-full mx-auto bg-white border border-[#E4E2DC] rounded-xl p-8">
        <Link href="/" className="font-semibold text-base tracking-tight">
          ContentOS
        </Link>
        <h1 className="text-2xl font-semibold mt-6">Log in to your workspace</h1>
        <p className="text-sm text-[#525866] mt-1">
          Continue editing projects, AI clips, and brand kits.
        </p>

        <a
          href={`${API_BASE}/auth/google`}
          className="mt-6 w-full flex items-center justify-center gap-2 border border-[#D4D1C9] bg-[#F9F8F6] hover:bg-[#EFECE5] text-sm font-medium py-2.5 rounded-md transition-colors"
        >
          Continue with Google
        </a>

        <div className="my-6 flex items-center gap-3 text-xs text-[#8F98AD]">
          <div className="h-px flex-1 bg-[#E4E2DC]" />
          <span>or with email</span>
          <div className="h-px flex-1 bg-[#E4E2DC]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#525866] mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="creator@example.com"
              className="w-full border border-[#D4D1C9] rounded-md px-3 py-2 text-sm focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#525866] mb-1">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full border border-[#D4D1C9] rounded-md px-3 py-2 text-sm focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          {error && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md p-3">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#111318] hover:bg-[#232938] disabled:opacity-60 text-white text-sm font-medium py-2.5 rounded-md transition-colors"
          >
            {loading ? "Signing in..." : "Log in"}
          </button>
        </form>

        <p className="mt-6 text-xs text-center text-[#525866]">
          New to ContentOS?{" "}
          <Link href="/signup" className="text-[#1D4ED8] font-medium hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
