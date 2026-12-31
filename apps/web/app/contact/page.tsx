"use client";
import { useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "../../components/ThemeToggle";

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
    <div className="cos-public min-h-screen bg-[#F9F8F6] text-[#111318]">
      <header className="border-b border-[#E4E2DC] bg-[#F9F8F6]">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="font-semibold tracking-tight text-lg text-[#111318]">
            ContentOS
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle variant="public" />
            <Link href="/dashboard" className="text-sm text-[#1D4ED8] hover:underline">
              Open Workspace
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-5 gap-10">
        <div className="md:col-span-2 space-y-4">
          <p className="text-xs font-mono uppercase tracking-widest text-[#1D4ED8]">Support</p>
          <h1
            className="text-4xl tracking-tight text-[#111318]"
            style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
          >
            Contact ContentOS
          </h1>
          <p className="text-sm text-[#525866] leading-relaxed">
            Need help with billing, Agency onboarding, custom limits, or render troubleshooting? Send a message and our
            team will respond within one business day.
          </p>
          <div className="pt-4 border-t border-[#E4E2DC] space-y-2 text-xs text-[#525866]">
            <p>
              <span className="font-medium text-[#111318]">Billing & Plans:</span> ₹ (Razorpay) & $ (Stripe)
            </p>
            <p>
              <span className="font-medium text-[#111318]">Legal:</span>{" "}
              <Link href="/privacy" className="underline">
                Privacy Policy
              </Link>{" "}
              ·{" "}
              <Link href="/terms" className="underline">
                Terms of Service
              </Link>
            </p>
          </div>
        </div>

        <div className="md:col-span-3">
          {submitted ? (
            <div className="p-6 rounded-xl bg-white border border-[#E4E2DC] space-y-3">
              <p className="text-xs font-mono uppercase tracking-wider text-emerald-700">Message Received</p>
              <h2 className="text-lg font-semibold text-[#111318]">Thanks for reaching out, {name || "Creator"}.</h2>
              <p className="text-sm text-[#525866]">
                We have logged your {topic.toLowerCase()} inquiry for <span className="text-[#111318]">{email}</span>.
              </p>
              <button
                onClick={() => {
                  setSubmitted(false);
                  setMessage("");
                }}
                className="text-sm text-[#1D4ED8] hover:underline"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-6 rounded-xl bg-white border border-[#E4E2DC] space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#525866] mb-1">YOUR NAME</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Alex"
                  className="w-full px-3 py-2 rounded-md border border-[#D4D1C9] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#525866] mb-1">EMAIL ADDRESS</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="you@domain.com"
                  className="w-full px-3 py-2 rounded-md border border-[#D4D1C9] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#525866] mb-1">TOPIC</label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[#D4D1C9] text-sm bg-white"
                >
                  <option>Billing & Plans</option>
                  <option>Technical Support</option>
                  <option>Agency / Enterprise Seats</option>
                  <option>Privacy / Data Request</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#525866] mb-1">MESSAGE</label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  placeholder="Tell us how we can help..."
                  className="w-full px-3 py-2 rounded-md border border-[#D4D1C9] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <button
                type="submit"
                className="cos-primary-btn w-full py-2.5 rounded-md bg-[#111318] hover:bg-[#232938] text-white text-sm font-medium transition-colors"
              >
                Send Message
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
