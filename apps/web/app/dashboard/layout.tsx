"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { api } from "../../lib/api";
import { ThemeToggle } from "../../components/ThemeToggle";

const NAV_ITEMS = [
  { label: "Overview", href: "/dashboard" },
  { label: "Projects", href: "/dashboard/projects" },
  { label: "AI Studio", href: "/dashboard/ai-studio" },
  { label: "My Clips", href: "/dashboard/clips" },
  { label: "Auto Captions", href: "/dashboard/captions" },
  { label: "Clip Editor", href: "/dashboard/editor" },
  { label: "Brand Studio", href: "/dashboard/brand-studio" },
  { label: "Content Calendar", href: "/dashboard/calendar" },
  { label: "Analytics", href: "/dashboard/analytics" },
  { label: "Team & Workspace", href: "/dashboard/team" },
  { label: "Media Library", href: "/dashboard/media" },
  { label: "Subscription & Usage", href: "/dashboard/billing" },
  { label: "Settings", href: "/dashboard/settings" },
];

function SidebarToggleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="9" y1="3" x2="9" y2="21" />
    </svg>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(true);

  // Auto-collapse sidebar on mobile so workspace gets full width
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setOpen(false);
    }
  }, []);

  async function handleLogout() {
    await api.auth.logout().catch(() => {});
    router.push("/login");
  }

  return (
    <div className="cos-workspace min-h-screen bg-[#0D0F14] text-[#F3F4F6] flex relative">
      {/* Mobile backdrop when sidebar is open */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 bg-black/60 z-30 md:hidden"
        />
      )}

      {/* Collapsible Sidebar */}
      <aside
        className={`${
          open ? "translate-x-0 w-60" : "-translate-x-full md:translate-x-0 md:w-0 md:overflow-hidden md:border-r-0"
        } fixed md:sticky top-0 left-0 z-40 h-screen shrink-0 border-r border-[#232938] bg-[#11141C] flex flex-col transition-all duration-200`}
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-[#232938] shrink-0">
          <Link href="/" className="font-semibold tracking-tight text-sm text-white">
            CONTENTOS
          </Link>
          <div className="flex items-center gap-1">
            <ThemeToggle variant="workspace" />
            <button
              onClick={() => setOpen(false)}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-md text-[#8F98AD] hover:text-white hover:bg-[#1A202E] transition-colors"
            >
              <SidebarToggleIcon />
            </button>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (typeof window !== "undefined" && window.innerWidth < 768) setOpen(false);
                }}
                className={`block px-3 py-2 rounded-md text-sm transition-colors ${
                  active
                    ? "bg-[#1D4ED8]/20 text-white font-medium border border-[#1D4ED8]/40"
                    : "text-[#C5CCD9] hover:text-white hover:bg-[#1A202E]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#232938] flex items-center justify-between text-xs text-[#8F98AD] shrink-0">
          <span>Workspace</span>
          <button onClick={handleLogout} className="text-[#C5CCD9] hover:text-white font-mono">
            Log out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {!open && (
          <div className="h-12 px-4 border-b border-[#232938] bg-[#11141C] flex items-center justify-between sticky top-0 z-20">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setOpen(true)}
                title="Open sidebar"
                aria-label="Open sidebar"
                className="p-1.5 rounded-md text-[#C5CCD9] hover:text-white hover:bg-[#1A202E] transition-colors"
              >
                <SidebarToggleIcon />
              </button>
              <span className="text-xs font-semibold tracking-tight text-white">CONTENTOS</span>
            </div>
            <ThemeToggle variant="workspace" />
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
