"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "../../../lib/api";

const ASPECT_RATIOS = ["9:16", "1:1", "4:5", "16:9"] as const;

function ClipEditorInner() {
  const searchParams = useSearchParams();
  const jobIdParam = searchParams.get("jobId") || "";
  const clipIndexParam = searchParams.get("clipIndex") || "0";

  const [projects, setProjects] = useState<any[]>([]);
  const [brandKits, setBrandKits] = useState<any[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedBrandKitId, setSelectedBrandKitId] = useState("");

  const [aspect, setAspect] = useState<(typeof ASPECT_RATIOS)[number]>("9:16");
  const [quality, setQuality] = useState<"720p" | "1080p">("1080p");
  const [focusX, setFocusX] = useState(50);
  const [focusY, setFocusY] = useState(50);
  const [trimStart, setTrimStart] = useState(12.4);
  const [trimEnd, setTrimEnd] = useState(58.0);
  const [captionMode, setCaptionMode] = useState<"word" | "sentence">("word");
  const [showLogo, setShowLogo] = useState(true);

  const [exporting, setExporting] = useState(false);
  const [exportJob, setExportJob] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.projects.list().catch(() => ({ projects: [] })), api.brandKits.list().catch(() => ({ brandKits: [] }))]).then(
      ([pRes, bRes]) => {
        const pList = pRes.projects || [];
        const bList = bRes.brandKits || [];
        setProjects(pList);
        setBrandKits(bList);
        if (pList.length > 0) setSelectedProjectId(pList[0]._id);
        const defKit = bList.find((k: any) => k.isDefault) || bList[0];
        if (defKit) setSelectedBrandKitId(defKit._id);
      }
    );
  }, []);

  const activeKit = brandKits.find((k) => k._id === selectedBrandKitId) || null;

  async function handleExport() {
    if (!selectedProjectId) {
      setError("Create a project in Projects first so this edited clip can be saved to your workspace.");
      return;
    }
    setExporting(true);
    setError("");
    try {
      const res = await api.jobs.enqueue({
        projectId: selectedProjectId,
        type: "edit_clip",
        payload: {
          sourceJobId: jobIdParam || null,
          clipIndex: Number(clipIndexParam),
          trimStart,
          trimEnd,
          aspectRatio: aspect,
          quality,
          focusPoint: { x: focusX, y: focusY },
          captions: { enabled: true, mode: captionMode },
          brandKitId: selectedBrandKitId || null,
          logoEnabled: showLogo,
        },
        idempotencyKey: `edit_${selectedProjectId}_${Date.now()}`,
      });
      setExportJob(res.job);
    } catch (err: any) {
      setError(err.message || "Export failed.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="flex-1 flex flex-col h-screen bg-[#0D0F14] text-[#F3F4F6]">
      <header className="h-14 px-5 border-b border-[#232938] bg-[#141821] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="bg-[#0D0F14] border border-[#232938] text-xs rounded px-2.5 py-1.5 max-w-[200px]"
          >
            {!projects.length && <option value="">Select Project</option>}
            {projects.map((p) => (
              <option key={p._id} value={p._id}>{p.title}</option>
            ))}
          </select>
          <span className="text-xs font-mono text-[#8F98AD] px-2 py-0.5 rounded bg-[#1E2433]">
            {Math.max(0.5, trimEnd - trimStart).toFixed(1)}s
          </span>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={quality}
            onChange={(e) => setQuality(e.target.value as "720p" | "1080p")}
            className="bg-[#0D0F14] border border-[#232938] text-xs rounded px-2.5 py-1.5"
          >
            <option value="1080p">1080p HD</option>
            <option value="720p">720p</option>
          </select>
          <button
            onClick={handleExport}
            disabled={exporting}
            className="bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-xs font-medium px-4 py-1.5 rounded-md"
          >
            {exporting ? "Queueing..." : "Export Clip"}
          </button>
        </div>
      </header>

      <div className="flex-1 grid grid-cols-12 min-h-0">
        {/* Left Controls */}
        <section className="col-span-4 border-r border-[#232938] bg-[#11141C] p-5 overflow-y-auto space-y-5">
          <div>
            <h3 className="text-xs font-mono uppercase tracking-wider text-[#8F98AD] mb-2">Brand Kit</h3>
            <select
              value={selectedBrandKitId}
              onChange={(e) => setSelectedBrandKitId(e.target.value)}
              className="w-full bg-[#0D0F14] border border-[#232938] text-xs rounded px-2.5 py-2"
            >
              <option value="">No Brand Kit</option>
              {brandKits.map((k) => (
                <option key={k._id} value={k._id}>{k.brandName}</option>
              ))}
            </select>
          </div>

          <div>
            <h3 className="text-xs font-mono uppercase tracking-wider text-[#8F98AD] mb-2">Aspect Ratio</h3>
            <div className="grid grid-cols-4 gap-2">
              {ASPECT_RATIOS.map((r) => (
                <button
                  key={r}
                  onClick={() => setAspect(r)}
                  className={`py-2 text-xs font-mono rounded border ${
                    aspect === r ? "border-[#1D4ED8] bg-[#1D4ED8]/20 text-white" : "border-[#232938] bg-[#141821] text-[#8F98AD]"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-mono text-[#8F98AD]">MANUAL FOCUS X</span>
                <span className="font-mono">{focusX}%</span>
              </div>
              <input type="range" min={0} max={100} value={focusX} onChange={(e) => setFocusX(Number(e.target.value))} className="w-full accent-[#1D4ED8]" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-mono text-[#8F98AD]">MANUAL FOCUS Y</span>
                <span className="font-mono">{focusY}%</span>
              </div>
              <input type="range" min={0} max={100} value={focusY} onChange={(e) => setFocusY(Number(e.target.value))} className="w-full accent-[#1D4ED8]" />
            </div>
          </div>

          <div>
            <h3 className="text-xs font-mono uppercase tracking-wider text-[#8F98AD] mb-2">Auto Captions</h3>
            <div className="flex gap-2 mb-3">
              <button
                onClick={() => setCaptionMode("word")}
                className={`flex-1 py-1.5 text-xs rounded border ${captionMode === "word" ? "border-[#1D4ED8] bg-[#1D4ED8]/20" : "border-[#232938]"}`}
              >
                Word-by-word
              </button>
              <button
                onClick={() => setCaptionMode("sentence")}
                className={`flex-1 py-1.5 text-xs rounded border ${captionMode === "sentence" ? "border-[#1D4ED8] bg-[#1D4ED8]/20" : "border-[#232938]"}`}
              >
                Sentence
              </button>
            </div>
            <label className="flex items-center justify-between text-xs text-[#C5CCD9] py-2 border-t border-[#232938]">
              <span>Brand Logo Overlay</span>
              <input type="checkbox" checked={showLogo} onChange={(e) => setShowLogo(e.target.checked)} />
            </label>
          </div>

          {error && <div className="text-xs text-red-300 bg-red-950/50 border border-red-800/60 rounded p-3">{error}</div>}
          {exportJob && (
            <div className="text-xs font-mono text-[#93C5FD] bg-[#1D4ED8]/15 border border-[#1D4ED8]/40 rounded p-3">
              Queued on EC2 worker • Job {exportJob.jobId} ({exportJob.status})
            </div>
          )}
        </section>

        {/* Live Stage */}
        <section className="col-span-8 flex flex-col items-center justify-center p-6 bg-[#0A0C10]">
          <div
            className="relative bg-[#161B26] border border-[#2A3142] rounded-lg flex items-center justify-center overflow-hidden"
            style={{
              aspectRatio: aspect.replace(":", " / "),
              height: aspect === "16:9" ? "250px" : "360px",
            }}
          >
            {showLogo && (
              <div
                className="absolute top-3 right-3 text-[10px] font-mono px-2 py-1 rounded border border-white/15"
                style={{ backgroundColor: activeKit?.primaryColor || "rgba(0,0,0,0.65)" }}
              >
                {activeKit?.brandName || "BRAND LOGO"}
              </div>
            )}
            <span className="text-xs font-mono text-[#8F98AD]">
              {aspect} • FOCUS {focusX}%,{focusY}%
            </span>
            <div className="absolute bottom-6 inset-x-4 text-center">
              <span className="inline-block bg-black/80 text-white text-sm font-semibold px-3 py-1 rounded">
                {captionMode === "word" ? (
                  <>
                    Ek video se{" "}
                    <span style={{ color: activeKit?.secondaryColor || "#F59E0B" }}>15 clips</span> ready
                  </>
                ) : (
                  "Ek long video se 15 publish-ready clips."
                )}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Multi-Track Timeline */}
      <section className="h-44 border-t border-[#232938] bg-[#141821] px-5 py-3 flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs font-mono text-[#8F98AD]">
          <span>TIMELINE LAYERS</span>
          <div className="flex items-center gap-4">
            <label>
              In:{" "}
              <input
                type="number"
                step="0.1"
                value={trimStart}
                onChange={(e) => setTrimStart(Number(e.target.value))}
                className="w-16 bg-[#0D0F14] border border-[#232938] rounded px-1.5 py-0.5 text-white"
              />
              s
            </label>
            <label>
              Out:{" "}
              <input
                type="number"
                step="0.1"
                value={trimEnd}
                onChange={(e) => setTrimEnd(Number(e.target.value))}
                className="w-16 bg-[#0D0F14] border border-[#232938] rounded px-1.5 py-0.5 text-white"
              />
              s
            </label>
          </div>
        </div>
        <div className="space-y-1.5 flex-1">
          <div className="h-8 rounded bg-[#1E293B] border border-[#334155] px-3 flex items-center text-xs font-mono text-[#93C5FD]">
            V1 • Master Clip ({trimStart.toFixed(1)}s – {trimEnd.toFixed(1)}s)
          </div>
          <div className="h-8 rounded bg-[#1A2520] border border-[#2D4739] px-3 flex items-center text-xs font-mono text-[#86EFAC]">
            T1 • Auto Captions ({captionMode}) — word timings synced
          </div>
          <div className="h-8 rounded bg-[#241E2E] border border-[#3D3152] px-3 flex items-center text-xs font-mono text-[#D8B4FE]">
            B1 • Brand Kit: {activeKit?.brandName || "None"} {showLogo ? "(Logo On)" : "(Hidden)"}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function ClipEditorPage() {
  return (
    <Suspense fallback={<main className="p-8 bg-[#0D0F14] flex-1 text-xs font-mono text-[#8F98AD]">Loading Clip Editor...</main>}>
      <ClipEditorInner />
    </Suspense>
  );
}
