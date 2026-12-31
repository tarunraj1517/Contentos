import Link from "next/link";

const METRICS = [
  { label: "Videos Processed", value: "12" },
  { label: "Clips Generated", value: "84" },
  { label: "This Month Usage", value: "56 min" },
  { label: "Remaining Minutes", value: "124 min" },
];

export default function DashboardOverviewPage() {
  return (
    <main className="p-8 space-y-8 bg-[#0D0F14] flex-1">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Creator Workspace</h1>
          <p className="text-sm text-[#8F98AD] mt-1">Manage projects, live AI jobs, and exported clips.</p>
        </div>
        <Link
          href="/dashboard/editor"
          className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium px-4 py-2 rounded-md"
        >
          + New Project
        </Link>
      </div>

      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {METRICS.map((m) => (
          <div key={m.label} className="bg-[#141821] border border-[#232938] rounded-lg p-5">
            <div className="text-xs font-mono uppercase tracking-wider text-[#8F98AD]">{m.label}</div>
            <div className="text-2xl font-semibold mt-2">{m.value}</div>
          </div>
        ))}
      </section>

      <section className="grid lg:grid-cols-2 gap-6">
        <div className="bg-[#141821] border border-[#232938] rounded-lg p-5">
          <h2 className="text-sm font-semibold mb-4">Recent Projects</h2>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between py-2 border-b border-[#232938]">
              <div>
                <div className="font-medium">Podcast Episode 01</div>
                <div className="text-xs text-[#8F98AD]">8 clips • 1080p • Brand Kit: Main Channel</div>
              </div>
              <Link href="/dashboard/editor" className="text-xs font-mono text-[#93C5FD] hover:underline">
                Open Editor
              </Link>
            </div>
            <div className="flex items-center justify-between py-2">
              <div>
                <div className="font-medium">Founder Interview — Hindi Documentary</div>
                <div className="text-xs text-[#8F98AD]">5 clips • Auto Captions (Hinglish)</div>
              </div>
              <Link href="/dashboard/editor" className="text-xs font-mono text-[#93C5FD] hover:underline">
                Open Editor
              </Link>
            </div>
          </div>
        </div>

        <div className="bg-[#141821] border border-[#232938] rounded-lg p-5">
          <h2 className="text-sm font-semibold mb-4">Live Processing Queue</h2>
          <div className="text-xs font-mono text-[#8F98AD] bg-[#0D0F14] border border-[#232938] rounded p-4">
            No active jobs running. Upload a video or paste a YouTube URL in AI Studio to queue a job on the EC2 render worker.
          </div>
        </div>
      </section>
    </main>
  );
}
