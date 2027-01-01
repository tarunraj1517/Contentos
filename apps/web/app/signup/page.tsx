"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "../../lib/api";
import { ThemeToggle } from "../../components/ThemeToggle";
import { SiteFooter } from "../../components/SiteFooter";
import { GoogleSignInButton } from "../../components/GoogleSignInButton";

export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState<"register" | "otp">("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.auth.signup({ name, email, password });
      setStep("otp");
    } catch (err: any) {
      setError(err.message || "Could not create account.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.auth.verifyOtp({ email, code: otpCode });
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Invalid OTP code.");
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
        {step === "register" ? (
          <>
            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-bold cos-tight">Create account.</h1>
              <p className="text-sm cos-muted">
                Set up your workspace and pick a plan to start generating clips.
              </p>
            </div>

            <GoogleSignInButton text="signup_with" onError={setError} />

            <form onSubmit={handleSignup} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="signup-name" className="block text-xs font-medium">
                  Full name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Tarun"
                  className="w-full cos-panel-2 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="signup-email" className="block text-xs font-medium">
                  Email
                </label>
                <input
                  id="signup-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="creator@example.com"
                  className="w-full cos-panel-2 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="signup-password" className="block text-xs font-medium">
                  Password
                </label>
                <input
                  id="signup-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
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
                {loading ? "Sending OTP..." : "Create Workspace →"}
              </button>
            </form>
          </>
        ) : (
          <>
            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-bold cos-tight">Verify email.</h1>
              <p className="text-sm cos-muted">
                Enter the 6-digit code sent to <span style={{ color: "var(--text)" }}>{email}</span>.
              </p>
            </div>

            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <input
                type="text"
                required
                maxLength={6}
                pattern="\d{6}"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="123456"
                className="w-full cos-panel-2 rounded-lg px-3 py-3 text-center cos-mono text-xl tracking-[0.4em] focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
              {error && (
                <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                  {error}
                </div>
              )}
              <button
                type="submit"
                disabled={loading || otpCode.length !== 6}
                className="w-full cos-btn-primary disabled:opacity-60 text-sm font-semibold py-2.5 rounded-lg"
              >
                {loading ? "Verifying..." : "Verify & Open →"}
              </button>
            </form>
          </>
        )}

        <div
          className="pt-4 border-t flex items-center justify-between text-xs cos-muted"
          style={{ borderColor: "var(--border)" }}
        >
          <span>Already have an account?</span>
          <Link href="/login" className="font-medium underline hover:opacity-80" style={{ color: "var(--text)" }}>
            Log in
          </Link>
        </div>
      </div>

            </div>
      <SiteFooter />
    </div>
  );
}
