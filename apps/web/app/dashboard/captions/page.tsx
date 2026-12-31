"use client";
import { useEffect, useState } from "react";
import { api } from "../../../lib/api";

interface CaptionLine {
  id: number;
  start: string;
  end: string;
  text: string;
}

const INITIAL_LINES: CaptionLine[] = [
  { id: 1, start: "00:00.0", end: "00:02.4", text: "Ek long video se 15 shorts kaise banayein?" },
  { id: 2, start: "00:02.5", end: "00:05.2", text: "Auto Captions har word ko real-time highlight karta hai." },
  { id: 3, start: "00:05.3", end: "00:08.0", text: "Manual timing aur font styling ka full control." },
];

export default function AutoCaptionsPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [projectId, setProjectId] = useState("");
  const [mode, setMode] = useState<"word" | "sentence">("word");
  const [language, setLanguage] = useState("Hinglish");
  const [translateTo, setTranslateTo] = useState("none");
  const [fontSize, setFontSize] = useState(26);
  const [textColor, setTextColor] = useState("#FFFFFF");
  const [highlightColor, setHighlightColor] = useState("#F59E0B");
  const [bgBox, setBgBox] = useState(true);
  const [position, setPosition] = useState<"bottom" | "center" | "top">("bottom");
  const [animation, setAnimation] = useState<"pop" | "highlight" | "fade">("highlight");

  const [lines, setLines] = useState<CaptionLine[]>(INITIAL_LINES);
  const [activeLineIdx, setActiveLineIdx] = useState(0);
  const [statusMsg, setStatusMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.projects
      .list()
      .then((res) => {
        const list = res.projects || [];
        setProjects(list);
        if (list.length > 0) setProjectId(list[0]._id);
      })
      .catch(() => {});
  }, []);

  function updateLine(idx: number, field: keyof CaptionLine, value: string) {
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, [field]: value } : l)));
  }

  async function handleQueueCaptionRender() {
    if (!projectId) {
      setStatusMsg("Create or select a project first to queue a burned-in caption render.");
      return;
    }
    setSubmitting(true);
    setStatusMsg("");
    try {
      const res = await api.jobs.enqueue({
        projectId,
        type: "auto_captions",
        payload: {
          mode,
          language,
          translateTo: translateTo === "none" ? null : translateTo,
          style: { fontSize, textColor, highlightColor, bgBox, position, animation },
          lines,
        },
        idempotencyKey: `captions_${projectId}_${Date.now()}`,
      });
      setStatusMsg(`Queued burned-in caption render (Job ID: ${res.job.jobId}).`);
    } catch (err: any) {
      setStatusMsg(err.message || "Could not queue caption render.");
    } finally {
      setSubmitting(false);
    }
  }

  const activeWords = (lines[activeLineIdx]?.text || "").split(" ");

  return (
    <main className="p-8 bg-[#0D0F14] flex-1 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Auto Captions</h1>
          <p className="text-sm text-[#8F98AD] mt-1">
            Word-by-word subtitle styling, translation, manual timing adjustments, and burned-in FFmpeg export.
          </p>
        </div>
        <button
          onClick={handleQueueCaptionRender}
          disabled={submitting}
          className="bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-medium px-5 py-2 rounded-md"
        >
          {submitting ? "Queueing..." : "Export Burned-In Captions"}
        </button>
      </div>

      {statusMsg && (
        <div className="text-xs font-mono text-[#93C5FD] bg-[#1D4ED8]/15 border border-[#1D4ED8]/40 rounded-md p-3">
          {statusMsg}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Controls */}
        <section className="lg:col-span-4 bg-[#141821] border border-[#232938] rounded-xl p-5 space-y-4">
          <div>
            <label className="block text-xs font-mono text-[#8F98AD] mb-1">PROJECT</label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full bg-[#0D0F14] border border-[#232938] rounded-md px-3 py-2 text-sm text-white"
            >
              {!projects.length && <option value="">No projects yet</option>}
              {projects.map((p) => (
                <option key={p._id} value={p._id}>{p.title}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setMode("word")}
              className={`py-2 text-xs rounded border ${mode === "word" ? "border-[#1D4ED8] bg-[#1D4ED8]/20" : "border-[#232938]"}`}
            >
              Word-by-word
            </button>
            <button
              onClick={() => setMode("sentence")}
              className={`py-2 text-xs rounded border ${mode === "sentence" ? "border-[#1D4ED8] bg-[#1D4ED8]/20" : "border-[#232938]"}`}
            >
              Sentence
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-mono text-[#8F98AD] mb-1">LANGUAGE</label>
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full bg-[#0D0F14] border border-[#232938] rounded px-2.5 py-2 text-xs">
                <option value="Hinglish">Hinglish</option>
                <option value="Hindi">Hindi</option>
                <option value="English">English</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono text-[#8F98AD] mb-1">TRANSLATE TO</label>
              <select value={translateTo} onChange={(e) => setTranslateTo(e.target.value)} className="w-full bg-[#0D0F14] border border-[#232938] rounded px-2.5 py-2 text-xs">
                <option value="none">No translation</option>
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
                <option value="Spanish">Spanish</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-mono text-[#8F98AD] mb-1">TEXT COLOR</label>
              <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="w-full h-8 bg-[#0D0F14] border border-[#232938] rounded" />
            </div>
            <div>
              <label className="block text-xs font-mono text-[#8F98AD] mb-1">SPOKEN WORD</label>
              <input type="color" value={highlightColor} onChange={(e) => setHighlightColor(e.target.value)} className="w-full h-8 bg-[#0D0F14] border border-[#232938] rounded" />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-mono text-[#8F98AD]">FONT SIZE</span>
              <span className="font-mono">{fontSize}px</span>
            </div>
            <input type="range" min={16} max={42} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-[#1D4ED8]" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-mono text-[#8F98AD] mb-1">POSITION</label>
              <select value={position} onChange={(e) => setPosition(e.target.value as any)} className="w-full bg-[#0D0F14] border border-[#232938] rounded px-2.5 py-2 text-xs">
                <option value="bottom">Bottom</option>
                <option value="center">Center</option>
                <option value="top">Top</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono text-[#8F98AD] mb-1">ANIMATION</label>
              <select value={animation} onChange={(e) => setAnimation(e.target.value as any)} className="w-full bg-[#0D0F14] border border-[#232938] rounded px-2.5 py-2 text-xs">
                <option value="highlight">Word Highlight</option>
                <option value="pop">Pop Scale</option>
                <option value="fade">Clean Fade</option>
              </select>
            </div>
          </div>

          <label className="flex items-center justify-between text-xs text-[#C5CCD9] pt-2 border-t border-[#232938]">
            <span>Background Box</span>
            <input type="checkbox" checked={bgBox} onChange={(e) => setBgBox(e.target.checked)} />
          </label>
        </section>

        {/* Live Subtitle Preview + Manual Timing Editor */}
        <section className="lg:col-span-8 space-y-5">
          <div className="bg-[#0A0C10] border border-[#232938] rounded-xl h-72 relative flex items-center justify-center overflow-hidden p-6">
            <span className="text-xs font-mono text-[#525866]">9:16 CAPTION PREVIEW ({animation.toUpperCase()})</span>
            <div
              className={`absolute inset-x-8 text-center ${
                position === "top" ? "top-6" : position === "center" ? "top-1/2 -translate-y-1/2" : "bottom-6"
              }`}
            >
              <span
                className={`inline-block font-bold leading-snug px-3 py-1.5 rounded ${bgBox ? "bg-black/80" : ""}`}
                style={{ fontSize: `${Math.min(28, fontSize)}px`, color: textColor }}
              >
                {activeWords.map((w, i) => (
                  <span key={i} style={{ color: mode === "word" && i === 1 ? highlightColor : textColor }}>
                    {w}{" "}
                  </span>
                ))}
              </span>
            </div>
          </div>

          <div className="bg-[#141821] border border-[#232938] rounded-xl p-5 space-y-3">
            <div className="text-xs font-mono uppercase tracking-wider text-[#8F98AD]">
              Manual Subtitle Timing & Correction
            </div>
            {lines.map((line, idx) => (
              <div
                key={line.id}
                onClick={() => setActiveLineIdx(idx)}
                className={`grid sm:grid-cols-12 gap-2 p-2.5 rounded-lg border cursor-pointer ${
                  activeLineIdx === idx ? "border-[#1D4ED8] bg-[#1A202E]" : "border-[#232938] bg-[#0D0F14]"
                }`}
              >
                <input
                  value={line.start}
                  onChange={(e) => updateLine(idx, "start", e.target.value)}
                  className="sm:col-span-2 bg-transparent border border-[#232938] rounded px-2 py-1 text-xs font-mono"
                />
                <input
                  value={line.end}
                  onChange={(e) => updateLine(idx, "end", e.target.value)}
                  className="sm:col-span-2 bg-transparent border border-[#232938] rounded px-2 py-1 text-xs font-mono"
                />
                <input
                  value={line.text}
                  onChange={(e) => updateLine(idx, "text", e.target.value)}
                  className="sm:col-span-8 bg-transparent border border-[#232938] rounded px-2 py-1 text-sm"
                />
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
