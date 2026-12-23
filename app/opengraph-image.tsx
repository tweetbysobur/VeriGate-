import { ImageResponse } from "next/og";

export const alt = "VeriGate: stablecoin payments that check who is paying first";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The share image: white page, the real VG mark, the landing headline in ink, one line of indigo field.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", padding: "72px 80px 0" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <svg width="56" height="56" viewBox="0 0 64 64" fill="none">
              <defs>
                <linearGradient id="vg" x1="4" y1="2" x2="60" y2="62" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#5B5BF7" />
                  <stop offset="1" stopColor="#7C4DFF" />
                </linearGradient>
              </defs>
              <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#vg)" />
              <g stroke="#fff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
                <path d="M13 27 L24 39 L50.65 25.54" />
                <path d="M50.65 25.54 A13 13 0 1 0 50.65 40.46" />
                <path d="M52 33 L43 33" />
              </g>
            </svg>
            <div style={{ display: "flex", fontSize: "38px", fontWeight: 600, color: "#14151a" }}>VeriGate</div>
          </div>
          <div
            style={{
              display: "flex",
              marginTop: "64px",
              maxWidth: "900px",
              fontSize: "72px",
              fontWeight: 600,
              color: "#14151a",
              lineHeight: 1.04,
              letterSpacing: "-2px",
            }}
          >
            Stablecoin payments that check who is paying first
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "28px 80px",
            background: "#2e2696",
            color: "#d9d6fa",
            fontSize: "26px",
          }}
        >
          <span>Checks by Cleanverse A-Pass and A-Token</span>
          <span>Settles on Monad</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
