"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "../../lib/api";
import { ThemeToggle } from "../../components/ThemeToggle";
import { SiteFooter } from "../../components/SiteFooter";
import { GoogleSignInButton } from "../../components/GoogleSignInButton";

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
    <div className="min-h-screen flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-10 gap-6">
      <div className="max-w-md w-full mx-auto flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-semibold text-sm tracking-tight">
          <img src="/favicon.svg" alt="Splicen" className="w-6 h-6 rounded" />
          <span>Splicen</span>
        </Link>
        <ThemeToggle variant="public" />
      </div>

      <div className="max-w-md w-full mx-auto cos-panel rounded-xl p-6 sm:p-8 space-y-6 my-8">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold cos-tight">Welcome back.</h1>
          <p className="text-sm cos-muted">Sign in to your Splicen workspace.</p>
        </div>

        <GoogleSignInButton text="continue_with" onError={setError} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs font-medium">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="creator@example.com"
              className="w-full cos-panel-2 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="block text-xs font-medium">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full cos-panel-2 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          {error && (
            <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg p-3">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full cos-btn-primary disabled:opacity-60 text-sm font-semibold py-2.5 rounded-lg transition-opacity"
          >
            {loading ? "Signing in..." : "Continue →"}
          </button>
        </form>

        <div
          className="pt-4 border-t flex items-center justify-between text-xs cos-muted"
          style={{ borderColor: "var(--border)" }}
        >
          <span>New to Splicen?</span>
          <Link href="/signup" className="font-medium underline hover:opacity-80" style={{ color: "var(--text)" }}>
            Create account
          </Link>
        </div>
      </div>

            </div>
      <SiteFooter />
    </div>
  );
}
