"use client";
import { useState } from "react";

const ASPECT_RATIOS = ["9:16", "1:1", "4:5", "16:9"] as const;

export default function ClipEditorPage() {
  const [aspect, setAspect] = useState<(typeof ASPECT_RATIOS)[number]>("9:16");
  const [quality, setQuality] = useState<"720p" | "1080p">("1080p");
  const [focusX, setFocusX] = useState(50);
  const [trimStart, setTrimStart] = useState(12.4);
  const [trimEnd, setTrimEnd] = useState(58.0);
  const [captionMode, setCaptionMode] = useState<"word" | "sentence">("word");
  const [showLogo, setShowLogo] = useState(true);
  const [exportStatus, setExportStatus] = useState<string>("");

  async function handleExport() {
    setExportStatus("Queued on EC2 render worker...");
  }

  return (
    <div className="flex-1 flex flex-col h-screen bg-[#0D0F14] text-[#F3F4F6]">
      <header className="h-14 px-5 border-b border-[#232938] bg-[#141821] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold">Podcast Episode 01 — Hook Clip #02</span>
          <span className="text-xs font-mono text-[#8F98AD] px-2 py-0.5 rounded bg-[#1E2433]">
            {(trimEnd - trimStart).toFixed(1)}s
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
            className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-medium px-4 py-1.5 rounded-md"
          >
            Export Clip
          </button>
        </div>
      </header>

      <div className="flex-1 grid grid-cols-12 min-h-0">
        {/* Left: Controls & Layers */}
        <section className="col-span-4 border-r border-[#232938] bg-[#11141C] p-5 overflow-y-auto space-y-6">
          <div>
            <h3 className="text-xs font-mono uppercase tracking-wider text-[#8F98AD] mb-3">Aspect Ratio</h3>
            <div className="grid grid-cols-4 gap-2">
              {ASPECT_RATIOS.map((r) => (
                <button
                  key={r}
                  onClick={() => setAspect(r)}
                  className={`py-2 text-xs font-mono rounded border ${
                    aspect === r
                      ? "border-[#1D4ED8] bg-[#1D4ED8]/20 text-white"
                      : "border-[#232938] bg-[#141821] text-[#8F98AD]"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-2">
              <span className="font-mono uppercase tracking-wider text-[#8F98AD]">Manual Focus Point (X)</span>
              <span className="font-mono">{focusX}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={focusX}
              onChange={(e) => setFocusX(Number(e.target.value))}
              className="w-full accent-[#1D4ED8]"
            />
          </div>

          <div>
            <h3 className="text-xs font-mono uppercase tracking-wider text-[#8F98AD] mb-3">Auto Captions</h3>
            <div className="flex gap-2 mb-3">
              <button
                onClick={() => setCaptionMode("word")}
                className={`flex-1 py-1.5 text-xs rounded border ${
                  captionMode === "word" ? "border-[#1D4ED8] bg-[#1D4ED8]/20" : "border-[#232938]"
                }`}
              >
                Word-by-word
              </button>
              <button
                onClick={() => setCaptionMode("sentence")}
                className={`flex-1 py-1.5 text-xs rounded border ${
                  captionMode === "sentence" ? "border-[#1D4ED8] bg-[#1D4ED8]/20" : "border-[#232938]"
                }`}
              >
                Sentence
              </button>
            </div>
            <label className="flex items-center justify-between text-xs text-[#C5CCD9] py-2 border-t border-[#232938]">
              <span>Brand Studio Logo Overlay</span>
              <input type="checkbox" checked={showLogo} onChange={(e) => setShowLogo(e.target.checked)} />
            </label>
          </div>

          {exportStatus && (
            <div className="text-xs font-mono text-[#93C5FD] bg-[#1D4ED8]/15 border border-[#1D4ED8]/40 rounded p-3">
              {exportStatus}
            </div>
          )}
        </section>

        {/* Center/Right: Live Stage */}
        <section className="col-span-8 flex flex-col items-center justify-center p-6 bg-[#0A0C10]">
          <div
            className="relative bg-[#161B26] border border-[#2A3142] rounded-lg flex items-center justify-center overflow-hidden"
            style={{
              aspectRatio: aspect.replace(":", " / "),
              height: aspect === "16:9" ? "260px" : "380px",
            }}
          >
            {showLogo && (
              <div className="absolute top-3 right-3 text-[10px] font-mono px-2 py-1 rounded bg-black/60 border border-white/15">
                BRAND LOGO
              </div>
            )}
            <span className="text-xs font-mono text-[#8F98AD]">
              PREVIEW STAGE • {aspect} • FOCUS {focusX}%
            </span>
            <div className="absolute bottom-6 inset-x-4 text-center">
              <span className="inline-block bg-black/80 text-white text-sm font-semibold px-3 py-1 rounded">
                {captionMode === "word" ? "Ek video se 15 clips ready" : "Ek long video se 15 publish-ready clips."}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom: Multi-Track Timeline */}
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
            B1 • Brand Kit Overlay {showLogo ? "(Active)" : "(Hidden)"}
          </div>
        </div>
      </section>
    </div>
  );
}
