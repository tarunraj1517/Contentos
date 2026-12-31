import Link from "next/link";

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

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0D0F14] text-[#F3F4F6] flex">
      <aside className="w-60 shrink-0 border-r border-[#232938] bg-[#11141C] flex flex-col">
        <div className="h-14 px-5 flex items-center justify-between border-b border-[#232938]">
          <Link href="/" className="font-semibold tracking-tight text-sm text-white">
            CONTENTOS
          </Link>
          <span className="text-[11px] font-mono text-[#8F98AD]">WORKSPACE</span>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block px-3 py-2 rounded-md text-sm text-[#C5CCD9] hover:text-white hover:bg-[#1A202E] transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-[#232938] text-xs text-[#8F98AD]">
          <div className="font-medium text-[#F3F4F6]">Creator Plan</div>
          <div className="mt-1 font-mono">124 / 180 min remaining</div>
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">{children}</div>
    </div>
  );
}
