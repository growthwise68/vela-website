// Shared layout for every opengraph-image.tsx / twitter-image.tsx route in
// the app. Rendered through Satori (via next/og's ImageResponse), which only
// supports a subset of CSS and TTF/OTF/WOFF fonts — NOT woff2, which is all
// this project ships (self-hosted to avoid next/font/google's build-time
// fetch flakiness, see src/app/layout.tsx). Rather than risk a broken/500
// share image from an unsupported font format with no way to test it in
// this environment, this deliberately uses Satori's built-in generic
// `serif`/`sans-serif` fonts instead of the real Cormorant/Outfit files.

export const shareImageSize = { width: 1200, height: 630 };
export const shareImageContentType = "image/png";

const GOLD = "#C49A3C";
const INK = "#2C2418";
const INK_MID = "#5A4F3E";
const CREAM = "#FAF6F0";

export function ShareImage({ tagline }: { tagline?: string }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: CREAM,
        padding: "80px",
        textAlign: "center",
      }}
    >
      <svg width="72" height="72" viewBox="0 0 20 20" style={{ marginBottom: 36 }}>
        <path
          d="M10 1.5l2.5 5.8 6.2.5-4.7 4.1 1.5 6.1L10 14.9 4.5 18l1.5-6.1-4.7-4.1 6.2-.5L10 1.5z"
          fill={GOLD}
        />
      </svg>
      <div
        style={{
          display: "flex",
          fontSize: 104,
          fontFamily: "serif",
          fontWeight: 400,
          color: INK,
          letterSpacing: "0.03em",
        }}
      >
        VÉLA
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 34,
          fontFamily: "sans-serif",
          fontWeight: 400,
          color: INK_MID,
          marginTop: 28,
          maxWidth: 880,
        }}
      >
        {tagline || "Rest and recovery for long-haul crew"}
      </div>
    </div>
  );
}
