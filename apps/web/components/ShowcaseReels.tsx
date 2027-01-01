"use client";
import { useEffect, useRef, useState } from "react";

interface ShowcaseItem {
  id: string;
  title: string;
  styleTag: string;
  duration: string;
  videoSrc: string;
  posterSrc: string;
  fit?: "cover" | "contain";
}

const SHOWCASE_REELS: ShowcaseItem[] = [
  {
    id: "reel-1",
    title: "Make Money by Making Money",
    styleTag: "Gold Glow",
    duration: "0:15",
    videoSrc: "/showcase/reel-1.mp4",
    posterSrc: "/showcase/reel-1.jpg",
    fit: "cover",
  },
  {
    id: "reel-2",
    title: "Short-Form Scrolling Trap",
    styleTag: "Amber Cinema",
    duration: "0:16",
    videoSrc: "/showcase/reel-2.mp4",
    posterSrc: "/showcase/reel-2.jpg",
    fit: "cover",
  },
  {
    id: "reel-3",
    title: "Hum Sab Ek Jaise Hain",
    styleTag: "Hinglish",
    duration: "0:16",
    videoSrc: "/showcase/reel-3.mp4",
    posterSrc: "/showcase/reel-3.jpg",
    fit: "cover",
  },
  {
    id: "reel-4",
    title: "Friends Who Tell the Truth",
    styleTag: "Minimal",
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
    <section id="showcase" className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold cos-tight">Real clips.</h2>
          <p className="text-sm cos-muted mt-1">Tap any reel to play with sound.</p>
        </div>
        <span className="hidden sm:inline-block cos-mono text-[11px] cos-muted">
          0 KB video until tapped
        </span>
      </div>

      <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible no-scrollbar">
        {SHOWCASE_REELS.map((item, idx) => {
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
              className="group relative shrink-0 w-[72vw] max-w-[260px] sm:w-auto sm:max-w-none snap-center aspect-[9/16] rounded-xl overflow-hidden bg-black cos-panel transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer select-none"
              style={isActive ? { borderColor: "#10B981" } : undefined}
            >
              {!isActive ? (
                <img
                  src={item.posterSrc}
                  alt={item.title}
                  loading={idx === 0 ? "eager" : "lazy"}
                  fetchPriority={idx === 0 ? "high" : "auto"}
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

              <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/70 to-transparent" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

              <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded cos-mono text-[10px] bg-black/70 text-white cos-keep-white border border-white/15">
                  {item.styleTag}
                </span>
                {isActive ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMuted((m) => !m);
                    }}
                    className="px-2 py-0.5 rounded cos-mono text-[10px] bg-emerald-500 text-black font-semibold"
                  >
                    {muted ? "MUTED" : "SOUND"}
                  </button>
                ) : (
                  <span className="px-1.5 py-0.5 rounded cos-mono text-[10px] bg-black/70 text-white cos-keep-white">
                    {item.duration}
                  </span>
                )}
              </div>

              {!isActive && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="w-11 h-11 rounded-full bg-white/90 text-black flex items-center justify-center shadow-lg transition-transform duration-200 group-hover:scale-105">
                    <svg className="w-4 h-4 translate-x-0.5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                </div>
              )}

              <div className="absolute bottom-2.5 inset-x-2.5 flex items-end justify-between gap-2">
                <p className="text-xs font-semibold text-white cos-keep-white truncate">
                  {item.title}
                </p>
                {isActive && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveId(null);
                    }}
                    className="shrink-0 w-6 h-6 rounded bg-black/75 border border-white/20 text-white cos-keep-white text-[11px] flex items-center justify-center"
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
