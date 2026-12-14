// Loads the real brand fonts for next/og's ImageResponse (via Satori, which
// only supports ttf/otf/woff — not the woff2 files self-hosted for the real
// site, see src/app/layout.tsx) from .ttf files bundled directly in the repo
// at src/app/fonts/og/. This is the officially documented local-font pattern
// for opengraph-image routes (fetch(new URL('./Font.ttf', import.meta.url)))
// and, critically, has no network dependency: an earlier version of this
// file fetched the fonts from Google Fonts at request time, which turned out
// to actually run at BUILD time (these routes get prerendered when
// possible) in an environment where that outbound fetch wasn't reliable,
// breaking the whole deployment. Reading a bundled local file can't fail
// that way.

async function loadLocalFont(relativePath: string): Promise<ArrayBuffer> {
  const res = await fetch(new URL(relativePath, import.meta.url));
  return res.arrayBuffer();
}

export type LoadedFont = {
  name: string;
  data: ArrayBuffer;
  weight: 300 | 400 | 500 | 600 | 700;
  style: "normal";
};

export async function loadShareImageFonts(): Promise<LoadedFont[]> {
  try {
    const [cormorantLight, cormorantRegular, dmMono, outfit] = await Promise.all([
      loadLocalFont("../app/fonts/og/cormorant-garamond-300.ttf"),
      loadLocalFont("../app/fonts/og/cormorant-garamond-400.ttf"),
      loadLocalFont("../app/fonts/og/dm-mono-400.ttf"),
      loadLocalFont("../app/fonts/og/outfit-400.ttf"),
    ]);
    return [
      { name: "Cormorant Garamond", data: cormorantLight, weight: 300, style: "normal" },
      { name: "Cormorant Garamond", data: cormorantRegular, weight: 400, style: "normal" },
      { name: "DM Mono", data: dmMono, weight: 400, style: "normal" },
      { name: "Outfit", data: outfit, weight: 400, style: "normal" },
    ];
  } catch {
    // Should not happen — these are bundled local files — but a share image
    // with the fallback font beats a failed build.
    return [];
  }
}

/**
 * ImageResponse's `fonts` option is all-or-nothing: Satori throws "No fonts
 * are loaded" if given an empty array, where omitting the option entirely
 * falls back fine to Satori's bundled default. Kept as a defensive guard —
 * loading local bundled files should always succeed, but if one ever goes
 * missing this keeps the build from failing outright.
 */
export function withOptionalFonts<T extends Record<string, unknown>>(
  base: T,
  fonts: LoadedFont[]
): T | (T & { fonts: LoadedFont[] }) {
  return fonts.length > 0 ? { ...base, fonts } : base;
}
