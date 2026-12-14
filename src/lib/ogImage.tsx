// Shared layouts for every opengraph-image.tsx route in the app, rendered
// through Satori (via next/og's ImageResponse). Two variants:
// - DefaultShareImage: the site-wide fallback (logo, wordmark, tagline).
// - PageShareImage: logo+wordmark top-left, a gold mono "eyebrow" label,
//   and the page's own title as the main element — used for every content
//   page (briefs, research, how-vela-works, pricing).
// Real brand fonts are loaded at request time by each route (see
// src/lib/ogFonts.ts) and passed into ImageResponse's `fonts` option —
// nothing here assumes a particular font actually loaded; if one didn't,
// Satori quietly falls back to its own default for that family name.

export const shareImageSize = { width: 1200, height: 630 };
export const shareImageContentType = "image/png";

const GOLD = "#C49A3C";
const INK = "#2C2418";
const INK_MID = "#5A4F3E";
const CREAM = "#FAF6F0";

// Simplified, solid-filled version of /vela-star.svg's four-point compass
// star — same outer path data as the real mark, but without its gradient
// fill or clip-path, which aren't reliably supported by Satori.
function StarMark({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="36 36 328 328"
      style={{ display: "flex", flexShrink: 0 }}
    >
      <path
        d="M200 40 Q230 170 340 200 Q230 230 200 360 Q170 230 60 200 Q170 170 200 40 Z"
        fill={GOLD}
      />
    </svg>
  );
}

export function DefaultShareImage() {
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
      <StarMark size={88} />
      <div
        style={{
          display: "flex",
          fontFamily: "Cormorant Garamond",
          fontSize: 112,
          fontWeight: 400,
          color: INK,
          letterSpacing: "0.02em",
          marginTop: 30,
        }}
      >
        VÉLA
      </div>
      <div
        style={{
          display: "flex",
          fontFamily: "Outfit",
          fontSize: 32,
          fontWeight: 400,
          color: INK_MID,
          marginTop: 26,
          maxWidth: 820,
          textAlign: "center",
          justifyContent: "center",
        }}
      >
        Rest and recovery for long-haul cabin crew
      </div>
    </div>
  );
}

export function PageShareImage({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        backgroundColor: CREAM,
        padding: "72px 84px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", marginBottom: 44 }}>
        <StarMark size={34} />
        <div
          style={{
            display: "flex",
            fontFamily: "Cormorant Garamond",
            fontSize: 30,
            fontWeight: 400,
            color: INK,
            marginLeft: 12,
            letterSpacing: "0.02em",
          }}
        >
          VÉLA
        </div>
      </div>
      <div
        style={{
          display: "flex",
          fontFamily: "DM Mono",
          fontSize: 22,
          fontWeight: 500,
          color: GOLD,
          letterSpacing: "0.18em",
          textTransform: "uppercase",
          marginBottom: 28,
        }}
      >
        {eyebrow}
      </div>
      <div
        style={{
          display: "flex",
          fontFamily: "Cormorant Garamond",
          fontSize: 58,
          fontWeight: 400,
          color: INK,
          lineHeight: 1.18,
          maxWidth: 980,
        }}
      >
        {title}
      </div>
      <div style={{ display: "flex", width: 72, height: 3, backgroundColor: GOLD, marginTop: 40 }} />
    </div>
  );
}
