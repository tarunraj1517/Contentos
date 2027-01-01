import Link from "next/link";

export function SiteFooter({ compact = false }: { compact?: boolean }) {
  return (
    <footer
      className="mt-auto w-full border-t"
      style={{
        backgroundColor: "color-mix(in srgb, var(--surface) 78%, transparent)",
        borderColor: "var(--border)",
      }}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <img src="/favicon.svg" alt="Splicen" className="w-5 h-5 rounded" />
          <span className="font-medium">Splicen</span>
          <span className="cos-muted">·</span>
          <span className="cos-mono text-[11px] cos-muted">© 2027</span>
        </div>

        <nav
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs"
          aria-label="Footer navigation"
        >
          {!compact && (
            <>
              <Link href="/long-video-to-short-video" className="cos-muted hover:underline">
                Long to Short Video
              </Link>
              <Link href="/youtube-to-reels" className="cos-muted hover:underline">
                YouTube to Reels
              </Link>
              <Link href="/hinglish-captions" className="cos-muted hover:underline">
                Hinglish Captions
              </Link>
              <Link href="/opus-clip-alternative-india" className="cos-muted hover:underline">
                Opus Clip Alternative
              </Link>
              <span className="cos-muted hidden sm:inline">·</span>
            </>
          )}
          <Link href="/privacy" className="cos-muted hover:underline">
            Privacy
          </Link>
          <Link href="/terms" className="cos-muted hover:underline">
            Terms
          </Link>
          <Link href="/contact" className="cos-muted hover:underline">
            Contact
          </Link>
          <span className="inline-flex items-center gap-1.5 cos-mono text-[11px] text-emerald-500">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            All systems operational
          </span>
        </nav>
      </div>
    </footer>
  );
}
