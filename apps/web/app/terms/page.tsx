import Link from "next/link";
import { ThemeToggle } from "../../components/ThemeToggle";

export default function TermsOfServicePage() {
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

      <main className="max-w-4xl mx-auto px-6 py-16 space-y-8">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-[#1D4ED8]">Legal</p>
          <h1
            className="text-4xl mt-2 tracking-tight text-[#111318]"
            style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
          >
            Terms of Service
          </h1>
          <p className="text-sm text-[#525866] mt-2">Effective Date: December 2026</p>
        </div>

        <section className="space-y-4 text-sm text-[#374151] leading-relaxed">
          <h2 className="text-base font-semibold text-[#111318]">1. Acceptable Use & Content Rights</h2>
          <p>
            You retain full ownership of all videos, captions, and brand assets you upload to or export from ContentOS.
            You represent that you hold the necessary rights or licenses to process any video submitted to the platform.
          </p>

          <h2 className="text-base font-semibold text-[#111318] pt-2">2. Plans, Quotas & Watermarks</h2>
          <p>
            Usage limits (monthly processing minutes, upload file size, concurrent jobs, storage capacity, and team
            seats) are enforced according to your active subscription tier. Free-tier exports include a subtle ContentOS
            mark; paid tiers (Creator, Pro, and Agency) export without watermarks.
          </p>

          <h2 className="text-base font-semibold text-[#111318] pt-2">3. Subscriptions & Billing</h2>
          <p>
            Paid plans renew on your selected monthly or yearly cycle via Razorpay or Stripe unless cancelled prior to
            the next billing date. Abuse of free-tier quotas, automated scraping, or attempts to bypass server limits
            may result in account suspension.
          </p>

          <h2 className="text-base font-semibold text-[#111318] pt-2">4. Contact</h2>
          <p>
            Questions regarding these terms can be directed via our{" "}
            <Link href="/contact" className="text-[#1D4ED8] underline">
              Contact page
            </Link>
            .
          </p>
        </section>
      </main>
    </div>
  );
}
