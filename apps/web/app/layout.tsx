import "./globals.css";
import type { Metadata } from "next";

const SITE_URL = "https://www.splicen.in";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Splicen — 1 Video. 10 Viral Reels. AI Video Clipper for India",
    template: "%s | Splicen",
  },
  description:
    "Turn one YouTube video or podcast into 10 ready-to-post 9:16 Instagram Reels and YouTube Shorts. AI hook detection, Auto-Cut silences, and Hindi/Hinglish word-level captions. Plans from ₹299/mo.",
  keywords: [
    "Splicen",
    "AI video clipper",
    "YouTube to Reels converter",
    "YouTube to Shorts AI",
    "Hinglish captions generator",
    "Hindi auto captions for Reels",
    "Opus Clip alternative India",
    "podcast clip maker",
    "auto cut silences video editor",
    "viral reels generator",
  ],
  authors: [{ name: "Splicen", url: SITE_URL }],
  creator: "Splicen",
  publisher: "Splicen",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: "Splicen",
    title: "Splicen — 1 Video. 10 Viral Reels.",
    description:
      "Turn any YouTube video or podcast into 9:16 Reels & Shorts with AI hook detection, Auto-Cut silences, and Hindi/Hinglish captions.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Splicen — 1 Video. 10 Viral Reels.",
    description:
      "AI video repurposing built for creators. Paste a YouTube link, get ready-to-post 9:16 Reels with Hinglish captions in minutes.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/site.webmanifest",
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "Splicen",
      url: SITE_URL,
      logo: `${SITE_URL}/icon-512.png`,
      description:
        "AI video repurposing platform that turns long-form YouTube videos and podcasts into vertical 9:16 Reels and Shorts with Hinglish captions.",
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#software`,
      name: "Splicen",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web",
      url: SITE_URL,
      description:
        "Turn 1 long-form video into 10 viral 9:16 Reels and Shorts with AI hook detection, Auto-Cut silences, Smart Face Crop, and Hindi/Hinglish word-level captions.",
      offers: {
        "@type": "AggregateOffer",
        priceCurrency: "INR",
        lowPrice: "299",
        highPrice: "2499",
        offerCount: "3",
      },
      featureList: [
        "YouTube link to 9:16 Reels & Shorts conversion",
        "AI viral hook & moment detection",
        "Auto-Cut dead silences & filler pauses",
        "Word-level Hindi, Hinglish, and English captions",
        "Smart 9:16 face-tracking crop",
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: [
        {
          "@type": "Question",
          name: "How does Splicen turn a YouTube video into Instagram Reels?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Paste any YouTube link or upload an MP4 video. Splicen transcribes the audio, scores the highest-retention hooks, crops to 9:16 vertical format, cuts dead silences, and burns word-level captions automatically.",
          },
        },
        {
          "@type": "Question",
          name: "Does Splicen support Hindi and Hinglish captions?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. Splicen generates accurate word-level captions in English, Hindi, and Romanized Hinglish tailored for Indian podcasts, creators, and Reels.",
          },
        },
        {
          "@type": "Question",
          name: "How much does Splicen cost in India?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Splicen starts at ₹299/month for the Creator plan (120 minutes/month), ₹799/month for Pro (450 minutes/month), and ₹2,499/month for Agency (1,500 minutes/month), with UPI and card payments via Razorpay.",
          },
        },
        {
          "@type": "Question",
          name: "Is Splicen a good Opus Clip alternative for Indian creators?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. Splicen offers AI hook clipping, Auto-Cut silences, and native Hinglish captions at Indian pricing starting at ₹299/month with Mumbai-hosted fast video delivery.",
          },
        },
        {
          "@type": "Question",
          name: "How long are my uploaded videos and clips stored?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Clips are automatically deleted 24 hours after download or 72 hours if unused to keep your workspace private and lightweight.",
          },
        },
      ],
    },
  ],
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var saved = localStorage.getItem('splicen-theme') || localStorage.getItem('contentos-theme');
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.dataset.theme = saved;
    } else {
      document.documentElement.dataset.theme = 'dark';
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased overflow-x-hidden">{children}</body>
    </html>
  );
}
