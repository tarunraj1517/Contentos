"use client";
import { useEffect, useRef, useState } from "react";

interface ShowcaseItem {
  id: string;
  title: string;
  styleTag: string;
  language: string;
  duration: string;
  videoSrc: string;
  posterSrc: string;
  fit?: "cover" | "contain";
}

const SHOWCASE_REELS: ShowcaseItem[] = [
  {
    id: "reel-1",
    title: "Make Money by Making Money",
    styleTag: "Podcast Gold Glow",
    language: "EN / Hinglish",
    duration: "0:15",
    videoSrc: "/showcase/reel-1.mp4",
    posterSrc: "/showcase/reel-1.jpg",
    fit: "cover",
  },
  {
    id: "reel-2",
    title: "Why Short-Form Scrolling Hooks You",
    styleTag: "Amber Cinema",
    language: "English",
    duration: "0:16",
    videoSrc: "/showcase/reel-2.mp4",
    posterSrc: "/showcase/reel-2.jpg",
    fit: "cover",
  },
  {
    id: "reel-3",
    title: "Hum Sab Ek Jaise Hain",
    styleTag: "Hinglish Viral",
    language: "Hinglish",
    duration: "0:16",
    videoSrc: "/showcase/reel-3.mp4",
    posterSrc: "/showcase/reel-3.jpg",
    fit: "cover",
  },
  {
    id: "reel-4",
    title: "Find Friends Who Tell the Truth",
    styleTag: "Minimal Editorial",
    language: "English",
    duration: "0:14",
    videoSrc: "/showcase/reel-4.mp4",
    posterSrc: "/showcase/reel-4.jpg",
    fit: "contain",
  },
];

export function ShowcaseReels() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [muted, setMuted] = useState(true);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  // Sync mute state on the currently active video element
  useEffect(() => {
    if (!activeId) return;
    const vid = videoRefs.current[activeId];
    if (vid) {
      vid.muted = muted;
      vid.play().catch(() => {});
    }
  }, [activeId, muted]);

  function handleCardClick(id: string) {
    if (activeId === id) {
      setMuted((prev) => !prev);
      return;
    }
    setActiveId(id);
    setMuted(false);
  }

  return (
    <section id="showcase" className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono uppercase tracking-widest text-[#1D4ED8]">
            Made for Viral Retention
          </p>
          <h2
            className="text-3xl sm:text-4xl tracking-tight text-[#111318]"
            style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
          >
            Studio-grade podcast reels, ready to post.
          </h2>
          <p className="text-sm text-[#525866]">
            Tap any clip to play with sound. Only the clip you tap streams — keeping the page instant on mobile and desktop.
          </p>
        </div>
        <span className="text-xs font-mono text-[#525866] px-3 py-1.5 rounded-full border border-[#E4E2DC] bg-white self-start sm:self-auto">
          4 Caption &amp; Cinema Styles
        </span>
      </div>

      {/* Mobile horizontal snap strip -> Desktop 4-column showcase */}
      <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 -mx-5 px-5 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-5 sm:overflow-visible">
        {SHOWCASE_REELS.map((item) => {
          const isActive = activeId === item.id;
          return (
            <div
              key={item.id}
              onClick={() => handleCardClick(item.id)}
              onMouseEnter={() => {
                if (!activeId) {
                  setMuted(true);
                  setActiveId(item.id);
                }
              }}
              onMouseLeave={() => {
                if (activeId === item.id && muted) {
                  setActiveId(null);
                }
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleCardClick(item.id);
                }
              }}
              aria-label={`Play ${item.title}`}
              className={`group relative shrink-0 w-[72vw] max-w-[270px] sm:w-auto sm:max-w-none snap-center aspect-[9/16] rounded-2xl overflow-hidden bg-[#0D0F14] border transition-all duration-200 cursor-pointer select-none ${
                isActive
                  ? "border-[#1D4ED8] shadow-2xl -translate-y-1"
                  : "border-[#232938] hover:border-[#3B82F6]/60 hover:-translate-y-1 shadow-lg"
              }`}
            >
              {/* Zero-lag poster image always rendered first; video mounts ONLY when active */}
              {!isActive ? (
                <img
                  src={item.posterSrc}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  className={`w-full h-full ${item.fit === "contain" ? "object-contain bg-black" : "object-cover"} transition-transform duration-300 group-hover:scale-[1.03]`}
                />
              ) : (
                <video
                  ref={(el) => {
                    videoRefs.current[item.id] = el;
                  }}
                  src={item.videoSrc}
                  poster={item.posterSrc}
                  autoPlay
                  loop
                  muted={muted}
                  playsInline
                  preload="metadata"
                  className={`w-full h-full ${item.fit === "contain" ? "object-contain bg-black" : "object-cover"}`}
                />
              )}

              {/* Subtle top/bottom gradient for legible badges */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/70 to-transparent" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

              {/* Top Badges */}
              <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider bg-black/65 text-white cos-keep-white border border-white/15 backdrop-blur-sm">
                  {item.styleTag}
                </span>
                {isActive ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMuted((m) => !m);
                    }}
                    className="px-2 py-1 rounded-full text-[10px] font-mono bg-[#1D4ED8] text-white cos-keep-white shadow"
                    aria-label={muted ? "Unmute video" : "Mute video"}
                  >
                    {muted ? "Muted" : "Sound On"}
                  </button>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-black/60 text-white/90 cos-keep-white">
                    {item.duration}
                  </span>
                )}
              </div>

              {/* Center Play Pill (only when paused/poster state) */}
              {!isActive && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-white/90 text-[#111318] flex items-center justify-center shadow-xl transition-transform duration-200 group-hover:scale-110">
                    <svg className="w-5 h-5 translate-x-0.5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                </div>
              )}

              {/* Bottom Caption Metadata */}
              <div className="absolute bottom-3 inset-x-3 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white cos-keep-white truncate">
                    {item.title}
                  </p>
                  <p className="text-[11px] font-mono text-white/75 cos-keep-white">
                    {item.language} · 1080p HD
                  </p>
                </div>
                {isActive && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveId(null);
                    }}
                    className="shrink-0 w-7 h-7 rounded-full bg-black/70 border border-white/20 text-white cos-keep-white text-xs flex items-center justify-center"
                    aria-label="Stop preview"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
