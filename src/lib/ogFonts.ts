// Loads real Google Fonts as TTF ArrayBuffers for next/og's ImageResponse,
// which (via Satori) only supports ttf/otf/woff — not the woff2 files this
// project self-hosts for the real site (src/app/layout.tsx explains why
// next/font/google isn't used there: its build-time CSS fetch is flaky on
// Vercel's build runner). This fetch is different in kind: it runs at
// REQUEST TIME inside the opengraph-image route handler, so a transient
// failure only breaks that one share-image render, not the whole site
// build. Every caller should still treat a failed/missing font as
// recoverable (Satori falls back to its built-in font for any family it
// wasn't given data for, rather than erroring).
//
// Google serves woff2 to modern browser user agents and ttf to old ones
// that predate woff2 support — spoofing an old Firefox UA is the standard,
// documented way (see Vercel's own og-image examples) to get a ttf URL back
// from the CSS2 API.
const OLD_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:60.0) Gecko/20100101 Firefox/60.0";

async function fetchTtf(family: string, weight: number): Promise<ArrayBuffer | null> {
  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&display=swap`;
    const css = await fetch(cssUrl, { headers: { "User-Agent": OLD_UA } }).then((res) => {
      if (!res.ok) throw new Error(`font CSS fetch failed: ${res.status}`);
      return res.text();
    });
    const match = css.match(/src: url\(([^)]+)\) format\('truetype'\)/);
    if (!match) return null;
    const res = await fetch(match[1]);
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

export type LoadedFont = {
  name: string;
  data: ArrayBuffer;
  weight: number;
  style: "normal";
};

const FONT_SPECS: { name: string; weight: number }[] = [
  { name: "Cormorant Garamond", weight: 400 },
  { name: "Cormorant Garamond", weight: 600 },
  { name: "DM Mono", weight: 500 },
  { name: "Outfit", weight: 400 },
];

export async function loadShareImageFonts(): Promise<LoadedFont[]> {
  const settled = await Promise.allSettled(
    FONT_SPECS.map(async (spec) => {
      const data = await fetchTtf(spec.name, spec.weight);
      if (!data) throw new Error(`no ttf for ${spec.name} ${spec.weight}`);
      return { name: spec.name, weight: spec.weight, style: "normal" as const, data };
    })
  );
  return settled
    .filter((r): r is PromiseFulfilledResult<LoadedFont> => r.status === "fulfilled")
    .map((r) => r.value);
}

/**
 * ImageResponse's `fonts` option is all-or-nothing: Satori throws "No fonts
 * are loaded" if you pass it an empty array, even though omitting the option
 * entirely is fine (it falls back to Satori's own bundled default font).
 * These opengraph-image routes get prerendered at BUILD time (not per
 * request, which is what the fetch-at-request-time reasoning above assumed),
 * so if the Google Fonts fetch can't reach the network from wherever the
 * build runs, every font in loadShareImageFonts() silently comes back empty
 * — this wraps that case so the build still succeeds, just with the
 * fallback font instead of the real brand fonts, rather than failing the
 * whole deployment.
 */
export function withOptionalFonts<T extends Record<string, unknown>>(
  base: T,
  fonts: LoadedFont[]
): T | (T & { fonts: LoadedFont[] }) {
  return fonts.length > 0 ? { ...base, fonts } : base;
}
