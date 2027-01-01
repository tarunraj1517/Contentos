import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Splicen handles uploaded videos, transcripts, auto-delete storage, and account data.",
  alternates: { canonical: "/privacy" },
};

import Link from "next/link";
import { ThemeToggle } from "../../components/ThemeToggle";
import { SiteFooter } from "../../components/SiteFooter";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bg) 88%, transparent)",
          borderColor: "var(--border)",
        }}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 font-semibold text-sm tracking-tight">
            <img src="/favicon.svg" alt="Splicen" className="w-6 h-6 rounded" />
            <span>Splicen</span>
            <span className="text-xs cos-muted">/</span>
            <span className="cos-mono text-xs cos-muted">privacy</span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle variant="public" />
            <Link href="/dashboard" className="px-3.5 py-1.5 rounded-md cos-btn-primary text-xs font-semibold">
              Workspace →
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <article className="cos-panel rounded-xl p-6 sm:p-8 space-y-6">
          <div className="border-b pb-5" style={{ borderColor: "var(--border)" }}>
            <span className="cos-mono text-[11px] uppercase tracking-wider text-emerald-500">Legal · /privacy</span>
            <h1 className="text-2xl sm:text-3xl font-bold cos-tight mt-1.5">Privacy Policy.</h1>
            <p className="text-sm cos-muted mt-1">Effective Date: January 2027 · How Splicen handles and auto-deletes your media.</p>
          </div>

          <div className="space-y-5 text-sm leading-relaxed">
            <section className="space-y-1.5">
              <h2 className="font-semibold">1. Information We Collect</h2>
              <p className="cos-muted">
                When you create a Splicen account, we store your name, email address, hashed password, workspace
                preferences, and billing metadata. Videos you upload or import are stored in encrypted AWS S3{" "}
                <span className="cos-mono">(eu-north-1)</span> solely to render your clips and captions.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-semibold">2. Automatic Media Retention (24h / 72h)</h2>
              <p className="cos-muted">
                To protect creator privacy and keep cloud storage clean, exported clips are automatically deleted from
                S3 <strong>24 hours after download</strong>, or <strong>72 hours after creation</strong> if unused.
                Brand Kit assets remain saved until you remove them.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-semibold">3. Payments & Third-Party Processors</h2>
              <p className="cos-muted">
                Subscriptions are processed securely by Razorpay (INR) and Stripe (USD). Splicen never stores raw card
                numbers, UPI PINs, or banking credentials on its servers.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-semibold">4. Your Content Rights & Account Deletion</h2>
              <p className="cos-muted">
                We never sell your media or train third-party models on your uploaded videos. You can delete projects,
                clips, or brand assets anytime from your workspace, or request full account deletion through{" "}
                <Link href="/contact" className="underline" style={{ color: "var(--text)" }}>
                  Contact Support
                </Link>
                .
              </p>
            </section>
          </div>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
