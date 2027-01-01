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
      <div
        className={`${
          compact ? "max-w-6xl" : "max-w-6xl"
        } mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs`}
      >
        <div className="flex items-center gap-2">
          <span className="w-5 h-5 rounded cos-btn-primary cos-mono text-[10px] font-bold flex items-center justify-center">
            C/
          </span>
          <span className="font-medium">ContentOS</span>
          <span className="cos-muted">·</span>
          <span className="cos-mono text-[11px] cos-muted">© 2027</span>
        </div>

        <nav
          className="flex flex-wrap items-center justify-center gap-4 text-xs"
          aria-label="Legal and support"
        >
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
