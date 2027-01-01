import "./globals.css";
import type { Metadata } from "next";

const SITE_URL = "https://www.splicen.in";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Splicen — Long Video to Short Video AI | 1 Video. 10 Viral Reels.",
    template: "%s | Splicen",
  },
  description:
    "Convert any long YouTube video or podcast into 10 ready-to-post 9:16 Instagram Reels and YouTube Shorts with AI. Auto-Cut silences, Smart Face Crop, and native Hindi/Hinglish captions. Plans from ₹299/mo.",
  keywords: [
    "Splicen",
    "long video to short video",
    "long video to short video AI",
    "YouTube long video to short clips",
    "YouTube ki long video se short clips kaise banaye",
    "AI video clipper India",
    "YouTube to Reels converter",
    "YouTube to Shorts AI",
    "Hinglish captions generator",
    "Hindi auto captions for Reels",
    "Opus Clip alternative India",
    "podcast clip maker",
    "auto cut silences video editor",
  ],
  authors: [{ name: "Splicen", url: SITE_URL }],
  creator: "Splicen",
  publisher: "Splicen",
  alternates: {
    canonical: "/",
    languages: {
      "en-IN": SITE_URL,
      "x-default": SITE_URL,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: "Splicen",
    title: "Splicen — Long Video to Short Video AI (1 Video → 10 Viral Reels)",
    description:
      "Turn any long YouTube video or podcast into 9:16 Reels & Shorts with AI hook detection, Auto-Cut silences, and Hindi/Hinglish captions.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Splicen — 1 Video. 10 Viral Reels.",
    description:
      "AI long-video-to-short-video clipper built for Indian creators. Paste a YouTube link, get ready-to-post 9:16 Reels with Hinglish captions in ~90 seconds.",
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
        "AI long-video-to-short-video platform that turns YouTube videos and podcasts into vertical 9:16 Instagram Reels and YouTube Shorts with native Hinglish captions.",
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#software`,
      name: "Splicen",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web",
      url: SITE_URL,
      description:
        "Convert 1 long-form YouTube video into 10 viral 9:16 Reels and Shorts with AI hook detection, Auto-Cut silences, Smart Face Crop, and Hindi/Hinglish word-level captions.",
      offers: {
        "@type": "AggregateOffer",
        priceCurrency: "INR",
        lowPrice: "299",
        highPrice: "2499",
        offerCount: "3",
      },
      featureList: [
        "Long YouTube video to short 9:16 Reels & Shorts conversion",
        "AI viral hook & retention moment detection",
        "Auto-Cut dead silences & filler pauses",
        "Word-level Hindi, Hinglish, and English captions",
        "Smart 9:16 face-tracking crop",
      ],
    },
    {
      "@type": "HowTo",
      "@id": `${SITE_URL}/#howto`,
      name: "How to Convert a Long YouTube Video into Short Clips with AI",
      description:
        "Turn any long YouTube video or podcast into ready-to-post 9:16 Instagram Reels and YouTube Shorts in 3 steps using Splicen.",
      totalTime: "PT2M",
      step: [
        {
          "@type": "HowToStep",
          position: 1,
          name: "Paste a YouTube Link",
          text: "Copy any public YouTube video or podcast URL and paste it into splicen.in (or upload an MP4 file).",
        },
        {
          "@type": "HowToStep",
          position: 2,
          name: "AI Clips, Cuts Silences & Adds Hinglish Captions",
          text: "Splicen AI scores the top viral hooks, removes dead air with Auto-Cut Pauses, crops the active speaker to 9:16, and generates word-level English, Hindi, or Hinglish captions.",
        },
        {
          "@type": "HowToStep",
          position: 3,
          name: "Download 1080x1920 9:16 Short Clips",
          text: "Preview your ranked short clips and download 1080x1920 MP4 files ready for Instagram Reels and YouTube Shorts.",
        },
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: [
        {
          "@type": "Question",
          name: "YouTube ki long video se short clips kaise banaye?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Splicen (splicen.in) par apna YouTube video link paste karein. AI automatically best viral hooks detect karta hai, dead air aur pauses cut karta hai, speaker face ko 9:16 vertical frame mein crop karta hai, aur word-by-word Hinglish ya Hindi captions add karke 1080x1920 Reels aur Shorts ready kar deta hai.",
          },
        },
        {
          "@type": "Question",
          name: "How does Splicen convert a long video to short videos automatically?",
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
