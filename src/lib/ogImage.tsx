// Night-sky share-image templates for every opengraph-image.tsx route in
// the app, rendered through Satori (via next/og's ImageResponse):
// - DefaultShareImage: the site-wide fallback (logo, wordmark, tagline,
//   centered).
// - PageShareImage: logo+wordmark top-left, a gold mono eyebrow, the page's
//   own title large in Cormorant, a gold rule, and a small URL line bottom
//   left — used for every content page (briefs, research, how-vela-works,
//   pricing).
// Both sit on the same NightSky background (navy, radial glow, fixed
// star-field, one faint constellation, a huge low-opacity logo watermark).
// Real brand fonts are loaded at request time by each route from local
// bundled .ttf files (src/lib/ogFonts.ts) and passed into ImageResponse's
// `fonts` option — nothing here assumes a particular font actually loaded;
// if one didn't, Satori falls back to its own default for that family name.

import { VELA_STAR_DATA_URI } from "./velaStarDataUri";
import { SMALL_STARS, GOLD_STARS, CONSTELLATION_POINTS } from "./ogStars";

export const shareImageSize = { width: 1200, height: 630 };
export const shareImageContentType = "image/png";

const NAVY = "#1A2540";
const GLOW = "#24315A";
const GOLD = "#C49A3C";
const CREAM = "#FAF6F0";

function Logo({ size }: { size: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={VELA_STAR_DATA_URI}
      width={size}
      height={size}
      style={{ display: "flex", flexShrink: 0 }}
    />
  );
}

function NightSky({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        backgroundColor: NAVY,
        overflow: "hidden",
      }}
    >
      {/* Radial glow behind the title area */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: "flex",
          backgroundImage: `radial-gradient(ellipse 700px 480px at 48% 42%, ${GLOW} 0%, rgba(36,49,90,0) 70%)`,
        }}
      />

      {/* Fixed star field */}
      {SMALL_STARS.map(([x, y, s, o], i) => (
        <div
          key={`s-${i}`}
          style={{
            position: "absolute",
            left: x,
            top: y,
            width: s,
            height: s,
            display: "flex",
            borderRadius: 9999,
            backgroundColor: CREAM,
            opacity: o,
          }}
        />
      ))}
      {GOLD_STARS.map(([x, y, s, o], i) => (
        <div key={`g-${i}`} style={{ position: "absolute", left: x - 6, top: y - 6, display: "flex" }}>
          {/* Soft glow halo, centered under the solid dot */}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: s + 12,
              height: s + 12,
              display: "flex",
              borderRadius: 9999,
              backgroundImage: `radial-gradient(circle, rgba(196,154,60,0.55) 0%, rgba(196,154,60,0) 70%)`,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 6,
              top: 6,
              width: s,
              height: s,
              display: "flex",
              borderRadius: 9999,
              backgroundColor: GOLD,
              opacity: o,
            }}
          />
        </div>
      ))}

      {/* Faint constellation, right third of the card */}
      <svg
        width={shareImageSize.width}
        height={shareImageSize.height}
        viewBox={`0 0 ${shareImageSize.width} ${shareImageSize.height}`}
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, display: "flex" }}
      >
        {CONSTELLATION_POINTS.slice(1).map(([x, y], i) => {
          const [px, py] = CONSTELLATION_POINTS[i];
          return (
            <line
              key={`cl-${i}`}
              x1={px}
              y1={py}
              x2={x}
              y2={y}
              stroke={CREAM}
              strokeWidth={1}
              strokeOpacity={0.15}
            />
          );
        })}
        {CONSTELLATION_POINTS.map(([x, y], i) => (
          <circle key={`cp-${i}`} cx={x} cy={y} r={2} fill={CREAM} fillOpacity={0.4} />
        ))}
      </svg>

      {/* Huge, faint logo watermark, partly off the right edge */}
      <div style={{ position: "absolute", top: 105, right: -130, display: "flex", opacity: 0.08 }}>
        <Logo size={420} />
      </div>

      {children}
    </div>
  );
}

export function DefaultShareImage() {
  return (
    <NightSky>
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
        }}
      >
        <Logo size={88} />
        <div
          style={{
            display: "flex",
            fontFamily: "Cormorant Garamond",
            fontWeight: 400,
            fontSize: 120,
            color: CREAM,
            letterSpacing: "0.02em",
            marginTop: 26,
          }}
        >
          VÉLA
        </div>
        <div style={{ display: "flex", width: 90, height: 3, backgroundColor: GOLD, marginTop: 30 }} />
        <div
          style={{
            display: "flex",
            fontFamily: "Outfit",
            fontWeight: 400,
            fontSize: 30,
            color: CREAM,
            opacity: 0.8,
            marginTop: 30,
            maxWidth: 760,
            textAlign: "center",
            justifyContent: "center",
          }}
        >
          Rest and recovery for long-haul cabin crew
        </div>
      </div>
    </NightSky>
  );
}

export function PageShareImage({
  eyebrow,
  title,
  titleSize = 72,
}: {
  eyebrow: string;
  title: string;
  titleSize?: number;
}) {
  return (
    <NightSky>
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px 80px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", marginBottom: 48 }}>
          <Logo size={36} />
          <div
            style={{
              display: "flex",
              fontFamily: "Cormorant Garamond",
              fontWeight: 400,
              fontSize: 32,
              color: CREAM,
              marginLeft: 14,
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
            fontWeight: 400,
            fontSize: 22,
            color: GOLD,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            marginBottom: 26,
          }}
        >
          {eyebrow}
        </div>
        <div
          style={{
            display: "flex",
            fontFamily: "Cormorant Garamond",
            fontWeight: 300,
            fontSize: titleSize,
            color: CREAM,
            lineHeight: 1.18,
            maxWidth: 720,
          }}
        >
          {title}
        </div>
        <div style={{ display: "flex", width: 72, height: 3, backgroundColor: GOLD, marginTop: 36 }} />
        <div
          style={{
            display: "flex",
            fontFamily: "DM Mono",
            fontWeight: 400,
            fontSize: 18,
            color: CREAM,
            opacity: 0.6,
            position: "absolute",
            left: 80,
            bottom: 56,
          }}
        >
          velaforcrew.com
        </div>
      </div>
    </NightSky>
  );
}
