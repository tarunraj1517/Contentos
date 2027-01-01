import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms of service, billing, and usage guidelines for Splicen AI video clipping.",
  alternates: { canonical: "/terms" },
};

import Link from "next/link";
import { ThemeToggle } from "../../components/ThemeToggle";
import { SiteFooter } from "../../components/SiteFooter";

export default function TermsOfServicePage() {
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
            <span className="cos-mono text-xs cos-muted">terms</span>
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
            <span className="cos-mono text-[11px] uppercase tracking-wider text-emerald-500">Legal · /terms</span>
            <h1 className="text-2xl sm:text-3xl font-bold cos-tight mt-1.5">Terms of Service.</h1>
            <p className="text-sm cos-muted mt-1">Effective Date: January 2027 · Paid-only quotas, billing, and content ownership.</p>
          </div>

          <div className="space-y-5 text-sm leading-relaxed">
            <section className="space-y-1.5">
              <h2 className="font-semibold">1. Content Ownership & Acceptable Use</h2>
              <p className="cos-muted">
                You retain 100% ownership of all source videos, captions, Brand Kit assets, and exported reels. You
                confirm that you hold the necessary rights or permission to process any media submitted to Splicen.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-semibold">2. Paid-Only Plans & Processing Quotas</h2>
              <p className="cos-muted">
                Splicen operates on a paid-only model with zero watermarks across all tiers:{" "}
                <strong>Creator</strong> (120 min/mo, 2 concurrent jobs, 1 seat), <strong>Pro</strong> (450 min/mo, 4
                concurrent jobs, 3 seats), and <strong>Agency</strong> (1,500 min/mo, 8 concurrent jobs, 15 seats).
                Unpaid accounts receive 0 monthly processing minutes until a subscription is activated.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-semibold">3. Subscriptions, Renewals & Fair Use</h2>
              <p className="cos-muted">
                Paid plans renew on your chosen monthly or yearly cycle via Razorpay or Stripe unless cancelled prior to
                the next billing date. Automated scraping, sharing credentials beyond seat limits, or attempting to
                bypass server quotas may result in account suspension.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-semibold">4. Contact & Support</h2>
              <p className="cos-muted">
                Questions about these terms, billing, or Agency onboarding can be sent anytime through our{" "}
                <Link href="/contact" className="underline" style={{ color: "var(--text)" }}>
                  Contact page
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
