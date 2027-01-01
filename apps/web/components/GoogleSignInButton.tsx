"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "../lib/api";

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (opts: {
            client_id: string;
            callback: (res: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: Record<string, string | number>
          ) => void;
        };
      };
    };
  }
}

export function GoogleSignInButton({
  text = "continue_with",
  onError,
}: {
  text?: "signin_with" | "signup_with" | "continue_with";
  onError?: (msg: string) => void;
}) {
  const router = useRouter();
  const btnRef = useRef<HTMLDivElement | null>(null);
  const [busy, setBusy] = useState(false);
  const clientId = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "").trim();

  useEffect(() => {
    if (!clientId || !btnRef.current) return;
    let cancelled = false;

    const initGoogle = () => {
      if (cancelled || !btnRef.current || !window.google?.accounts?.id) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response: { credential?: string }) => {
          if (!response?.credential) {
            onError?.("Google sign-in was cancelled.");
            return;
          }
          setBusy(true);
          onError?.("");
          try {
            await api.auth.googleLogin(response.credential);
            router.push("/dashboard");
          } catch (err: any) {
            onError?.(err?.message || "Google sign-in failed. Please try again.");
          } finally {
            setBusy(false);
          }
        },
      });
      btnRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(btnRef.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        text,
        shape: "rectangular",
        width: Math.min(btnRef.current.offsetWidth || 360, 400),
      });
    };

    if (window.google?.accounts?.id) {
      initGoogle();
      return () => {
        cancelled = true;
      };
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener("load", initGoogle);
      return () => {
        cancelled = true;
        existing.removeEventListener("load", initGoogle);
      };
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = initGoogle;
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [clientId, text, router, onError]);

  if (!clientId) return null;

  return (
    <div className="space-y-4">
      <div
        className={`w-full flex justify-center ${busy ? "opacity-60 pointer-events-none" : ""}`}
      >
        <div ref={btnRef} className="w-full flex justify-center min-h-[42px]" />
      </div>
      <div className="relative flex items-center justify-center">
        <div className="w-full border-t" style={{ borderColor: "var(--border)" }} />
        <span
          className="px-3 text-[11px] cos-mono cos-muted uppercase tracking-wider shrink-0"
          style={{ backgroundColor: "var(--surface)" }}
        >
          or
        </span>
        <div className="w-full border-t" style={{ borderColor: "var(--border)" }} />
      </div>
    </div>
  );
}
