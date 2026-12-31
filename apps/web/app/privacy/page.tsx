import Link from "next/link";
import { ThemeToggle } from "../../components/ThemeToggle";

export default function PrivacyPolicyPage() {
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
            Privacy Policy
          </h1>
          <p className="text-sm text-[#525866] mt-2">Effective Date: December 2026</p>
        </div>

        <section className="space-y-4 text-sm text-[#374151] leading-relaxed">
          <h2 className="text-base font-semibold text-[#111318]">1. Information We Collect</h2>
          <p>
            When you create a ContentOS account, we collect your name, email address, hashed authentication
            credentials, workspace preferences, and billing metadata. When you upload videos or provide video links for
            clipping, those files are stored in encrypted object storage solely to process your requested edits and
            exports.
          </p>

          <h2 className="text-base font-semibold text-[#111318] pt-2">2. How We Use Your Content</h2>
          <p>
            Uploaded media and generated clips are processed strictly to deliver AI moment detection, Auto Captions,
            Brand Kit overlays, and video rendering inside your workspace. We do not sell your media or personal data to
            third parties.
          </p>

          <h2 className="text-base font-semibold text-[#111318] pt-2">3. Payments & Third-Party Processors</h2>
          <p>
            Subscription payments are processed securely by Razorpay (INR) and Stripe (USD). ContentOS does not store
            raw credit card numbers or banking credentials on its servers.
          </p>

          <h2 className="text-base font-semibold text-[#111318] pt-2">4. Data Retention & Deletion</h2>
          <p>
            You may delete projects, clips, and brand assets directly from your workspace at any time. To request full
            account deletion or data export, contact us through the{" "}
            <Link href="/contact" className="text-[#1D4ED8] underline">
              Contact Support
            </Link>{" "}
            page.
          </p>
        </section>
      </main>
    </div>
  );
}
