"use client";
import { useEffect, useState } from "react";

export function ThemeToggle({ variant = "workspace" }: { variant?: "public" | "workspace" }) {
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  useEffect(() => {
    const current = document.documentElement.dataset.theme;
    if (current === "light" || current === "dark") {
      setTheme(current);
    } else {
      const saved = localStorage.getItem("contentos-theme");
      if (saved === "light" || saved === "dark") {
        setTheme(saved);
        document.documentElement.dataset.theme = saved;
      } else {
        const fallback = variant === "public" ? "light" : "dark";
        setTheme(fallback);
        document.documentElement.dataset.theme = fallback;
      }
    }
  }, [variant]);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("contentos-theme", next);
    } catch {
      // ignore storage quota errors
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Switch to day mode" : "Switch to night mode"}
      title={theme === "dark" ? "Switch to day mode" : "Switch to night mode"}
      className={
        variant === "public"
          ? "p-2 rounded-md border border-[#D4D1C9] text-[#525866] hover:text-[#111318] hover:bg-black/5 transition-colors cos-theme-btn"
          : "p-1.5 rounded-md text-[#8F98AD] hover:text-white hover:bg-[#1A202E] transition-colors"
      }
    >
      {theme === "dark" ? (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2" />
          <path d="M12 20v2" />
          <path d="m4.93 4.93 1.41 1.41" />
          <path d="m17.66 17.66 1.41 1.41" />
          <path d="M2 12h2" />
          <path d="M20 12h2" />
          <path d="m6.34 17.66-1.41 1.41" />
          <path d="m19.07 4.93-1.41 1.41" />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      )}
    </button>
  );
}
