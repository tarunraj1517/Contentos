import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ContentOS — One video. Multiple content. One workspace.",
  description:
    "Turn one long-form video into multiple publish-ready shorts with AI clip detection, word-level Auto Captions, advanced timeline editing, and Brand Studio.",
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var saved = localStorage.getItem('contentos-theme');
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.dataset.theme = saved;
    } else {
      var isDash = window.location.pathname.startsWith('/dashboard') || window.location.pathname.startsWith('/admin');
      document.documentElement.dataset.theme = isDash ? 'dark' : 'light';
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
