import { ImageResponse } from "next/og";

export const alt = "Splicen — 1 Video. 10 Viral Reels.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#09090B",
          color: "#FAFAFA",
          padding: "64px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "52px",
              height: "52px",
              borderRadius: "12px",
              backgroundColor: "#FAFAFA",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="32" height="32" viewBox="0 0 64 64" fill="none">
              <path d="M16 14H48V24H26L16 14Z" fill="#09090B" />
              <path d="M16 28H48L38 38H16V28Z" fill="#09090B" />
              <path d="M26 42H48V52H16L26 42Z" fill="#09090B" />
            </svg>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.03em" }}>
              Splicen
            </span>
            <span style={{ fontSize: "15px", color: "#A1A1AA" }}>splicen.in</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
          <div
            style={{
              fontSize: "76px",
              fontWeight: 800,
              lineHeight: 1.04,
              letterSpacing: "-0.04em",
            }}
          >
            1 Video. 10 Viral Reels.
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#A1A1AA",
              lineHeight: 1.4,
            }}
          >
            Turn YouTube videos &amp; podcasts into 9:16 Reels and Shorts with AI hook
            detection, Auto-Cut silences, and Hindi/Hinglish word-level captions.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #27272A",
            paddingTop: "24px",
            fontSize: "18px",
            color: "#D4D4D8",
          }}
        >
          <span>AI Hook Detection · Auto-Cut Silences · Hinglish Captions</span>
          <span style={{ color: "#FAFAFA", fontWeight: 600 }}>Starts at ₹299/mo</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
