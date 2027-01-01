"use client";
import { useEffect, useState } from "react";

export function ThemeToggle({ variant = "workspace" }: { variant?: "public" | "workspace" }) {
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  useEffect(() => {
    const current = document.documentElement.dataset.theme;
    if (current === "light" || current === "dark") {
      setTheme(current);
    } else {
      try {
        const saved = localStorage.getItem("splicen-theme") || localStorage.getItem("contentos-theme");
        const initial = saved === "light" || saved === "dark" ? saved : "dark";
        setTheme(initial);
        document.documentElement.dataset.theme = initial;
      } catch {
        setTheme("dark");
        document.documentElement.dataset.theme = "dark";
      }
    }
  }, [variant]);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("splicen-theme", next);
    } catch {
      // ignore storage errors
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      className="px-2.5 py-1.5 rounded-md cos-panel cos-mono text-[11px] font-medium hover:opacity-80 transition-opacity"
    >
      {theme === "dark" ? "LIGHT" : "DARK"}
    </button>
  );
}
