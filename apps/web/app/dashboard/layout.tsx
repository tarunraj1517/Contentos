"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { api } from "../../lib/api";
import { ThemeToggle } from "../../components/ThemeToggle";
import { SiteFooter } from "../../components/SiteFooter";

const NAV_WORKSPACE = [
  { label: "Overview", href: "/dashboard" },
  { label: "AI Studio", href: "/dashboard/ai-studio" },
  { label: "My Clips", href: "/dashboard/clips" },
  { label: "Editor", href: "/dashboard/editor" },
  { label: "My Videos", href: "/dashboard/projects" },
  { label: "Caption Styles", href: "/dashboard/captions" },
  { label: "Brand Kit", href: "/dashboard/brand-studio" },
  { label: "Post Planner", href: "/dashboard/calendar" },
  { label: "Stats", href: "/dashboard/analytics" },
];

const NAV_ACCOUNT = [
  { label: "Uploaded Files", href: "/dashboard/media" },
  { label: "Team", href: "/dashboard/team" },
  { label: "Billing", href: "/dashboard/billing" },
  { label: "Settings", href: "/dashboard/settings" },
];

function SidebarToggleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="9" y1="3" x2="9" y2="21" />
    </svg>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(true);

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setOpen(false);
    }
  }, []);

  async function handleLogout() {
    await api.auth.logout().catch(() => {});
    router.push("/login");
  }

  function renderNavLink(item: { label: string; href: string }) {
    const active = pathname === item.href;
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => {
          if (typeof window !== "undefined" && window.innerWidth < 768) setOpen(false);
        }}
        className={`block px-2.5 py-2 rounded-lg text-[13px] transition-colors border ${
          active
            ? "cos-panel-2 font-semibold"
            : "border-transparent cos-muted hover:opacity-100"
        }`}
        style={active ? { color: "var(--text)" } : undefined}
      >
        {item.label}
      </Link>
    );
  }

  return (
    <div className="cos-workspace min-h-screen flex relative">
      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 md:hidden"
        />
      )}

      <aside
        className={`${
          open ? "translate-x-0 w-56" : "-translate-x-full md:translate-x-0 md:w-0 md:overflow-hidden md:border-r-0"
        } fixed md:sticky top-0 left-0 z-40 h-screen shrink-0 border-r flex flex-col transition-all duration-200`}
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
      >
        <div
          className="h-14 px-3.5 flex items-center justify-between border-b shrink-0"
          style={{ borderColor: "var(--border)" }}
        >
          <Link href="/" className="flex items-center gap-2 font-semibold text-sm tracking-tight">
            <span className="w-6 h-6 rounded cos-btn-primary cos-mono text-[11px] font-bold flex items-center justify-center">
              C/
            </span>
            <span>ContentOS</span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            className="p-1.5 rounded-md cos-muted hover:opacity-100 transition-opacity"
          >
            <SidebarToggleIcon />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto no-scrollbar">
          <div>
            <div className="px-2.5 pb-1.5 cos-mono text-[10px] uppercase tracking-wider cos-muted">
              Workspace
            </div>
            <div className="space-y-0.5">{NAV_WORKSPACE.map(renderNavLink)}</div>
          </div>

          <div>
            <div className="px-2.5 pb-1.5 cos-mono text-[10px] uppercase tracking-wider cos-muted">
              Account
            </div>
            <div className="space-y-0.5">{NAV_ACCOUNT.map(renderNavLink)}</div>
          </div>
        </nav>

        <div
          className="p-3 border-t flex items-center justify-between gap-2 shrink-0"
          style={{ borderColor: "var(--border)" }}
        >
          <ThemeToggle variant="workspace" />
          <button
            type="button"
            onClick={handleLogout}
            className="px-2.5 py-1.5 rounded-md cos-panel-2 cos-mono text-[11px] cos-muted hover:opacity-100"
          >
            Log out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {!open && (
          <div
            className="h-14 px-4 border-b flex items-center justify-between sticky top-0 z-20 backdrop-blur-md"
            style={{
              backgroundColor: "color-mix(in srgb, var(--bg) 88%, transparent)",
              borderColor: "var(--border)",
            }}
          >
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setOpen(true)}
                title="Open sidebar"
                aria-label="Open sidebar"
                className="p-1.5 rounded-md cos-panel cos-muted hover:opacity-100"
              >
                <SidebarToggleIcon />
              </button>
              <Link href="/" className="flex items-center gap-2 font-semibold text-sm tracking-tight">
                <span className="w-6 h-6 rounded cos-btn-primary cos-mono text-[11px] font-bold flex items-center justify-center">
                  C/
                </span>
                <span>ContentOS</span>
              </Link>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle variant="workspace" />
              <Link
                href="/dashboard/ai-studio"
                className="px-3 py-1.5 rounded-md cos-btn-primary text-xs font-semibold"
              >
                + New
              </Link>
            </div>
          </div>
        )}
        <div className="flex-1">{children}</div>
        <SiteFooter compact />
      </div>
    </div>
  );
}
