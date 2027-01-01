"use client";
import { useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "../../components/ThemeToggle";
import { SiteFooter } from "../../components/SiteFooter";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Billing & Plans");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !message.trim()) return;
    setSubmitted(true);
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
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 font-semibold text-sm tracking-tight">
            <span className="w-6 h-6 rounded cos-btn-primary cos-mono text-[11px] font-bold flex items-center justify-center">
              C/
            </span>
            <span>ContentOS</span>
            <span className="text-xs cos-muted">/</span>
            <span className="cos-mono text-xs cos-muted">contact</span>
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
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <div className="lg:col-span-2 cos-panel rounded-xl p-6 space-y-5">
            <div>
              <span className="cos-mono text-[11px] uppercase tracking-wider text-emerald-500">Support · /contact</span>
              <h1 className="text-2xl sm:text-3xl font-bold cos-tight mt-1.5">Contact Us.</h1>
              <p className="text-sm cos-muted mt-1.5">
                Need help with billing, Agency onboarding, or render issues? Our team responds within one business day.
              </p>
            </div>

            <div className="pt-4 border-t space-y-3 text-xs" style={{ borderColor: "var(--border)" }}>
              <div className="flex items-center justify-between">
                <span className="cos-muted">Billing</span>
                <span className="cos-mono">Razorpay (₹) · Stripe ($)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="cos-muted">Response SLA</span>
                <span className="cos-mono text-emerald-500">&lt; 24 hours</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="cos-muted">Worker Region</span>
                <span className="cos-mono">ap-south-1 (Mumbai)</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3 cos-panel rounded-xl p-6">
            {submitted ? (
              <div className="py-10 text-center space-y-3">
                <span className="inline-flex w-10 h-10 rounded-full cos-panel-2 items-center justify-center cos-mono text-emerald-500 text-sm">
                  OK
                </span>
                <h2 className="text-base font-bold cos-tight">Message received.</h2>
                <p className="text-xs cos-muted max-w-sm mx-auto">
                  Ticket logged under &ldquo;{topic}&rdquo;. We will reply to {email} within 24 hours.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setName("");
                    setEmail("");
                    setMessage("");
                  }}
                  className="px-4 py-2 rounded-lg cos-panel-2 cos-mono text-xs hover:opacity-80"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label className="block cos-mono text-[11px] uppercase tracking-wider cos-muted">Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      placeholder="Your name"
                      className="w-full px-3 py-2 rounded-lg cos-panel-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block cos-mono text-[11px] uppercase tracking-wider cos-muted">Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="you@studio.in"
                      className="w-full px-3 py-2 rounded-lg cos-panel-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block cos-mono text-[11px] uppercase tracking-wider cos-muted">Topic</label>
                  <select
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg cos-panel-2 text-sm"
                  >
                    <option value="Billing & Plans">Billing & Plans</option>
                    <option value="Render or Upload Issue">Render or Upload Issue</option>
                    <option value="Agency Onboarding">Agency Onboarding</option>
                    <option value="Account & Privacy Request">Account & Privacy Request</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block cos-mono text-[11px] uppercase tracking-wider cos-muted">Message</label>
                  <textarea
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                    placeholder="Tell us what you need help with..."
                    className="w-full px-3 py-2 rounded-lg cos-panel-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 resize-none"
                  />
                </div>

                <button type="submit" className="w-full sm:w-auto px-5 py-2.5 rounded-lg cos-btn-primary text-xs font-semibold">
                  Send Message →
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
