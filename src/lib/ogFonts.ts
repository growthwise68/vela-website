// Loads the real brand fonts for next/og's ImageResponse (via Satori) from
// STATIC .ttf files bundled directly in the repo at src/app/fonts/og/.
//
// Satori only accepts static ttf/otf — not variable fonts (the "[wght]"
// files Google Fonts ships by default for these three families) and not
// woff2 (which is what this project self-hosts for the real site, see
// src/app/layout.tsx). The files here were produced by downloading each
// family's variable font from Google's own GitHub repo and instancing a
// true static weight out of it with fonttools' varLib.instancer (confirmed
// via TTFont inspection: no `fvar` table, correct OS/2.usWeightClass, and
// genuinely different glyph metrics between the Light and Regular
// instances — not just two copies of the same default instance), since the
// upstream repo no longer ships separate static files for Cormorant
// Garamond or Outfit the way it still does for DM Mono.
//
// This has no network dependency — an earlier version fetched fonts from
// Google Fonts at what turned out to be build time (these routes get
// prerendered when possible), which broke the deploy outright, and the
// version after that used real static files but Satori still fell back to
// its default font because those files turned out to still be variable
// instances rather than truly static ones.
//
// The `name`/`weight` values registered here are what Satori actually
// matches against each element's `fontFamily`/`fontWeight` CSS — not the
// font file's own internal name-table metadata (which is stale/wrong on
// the instanced files, e.g. still says "Cormorant Garamond Light" for the
// Regular instance; harmless, since it's never read for this).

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

type FontSpec = { name: string; weight: LoadedFont["weight"]; path: string };

const FONT_SPECS: FontSpec[] = [
  { name: "Cormorant Garamond", weight: 300, path: "../app/fonts/og/CormorantGaramond-Light.ttf" },
  { name: "Cormorant Garamond", weight: 400, path: "../app/fonts/og/CormorantGaramond-Regular.ttf" },
  { name: "DM Mono", weight: 400, path: "../app/fonts/og/DMMono-Regular.ttf" },
  { name: "Outfit", weight: 400, path: "../app/fonts/og/Outfit-Regular.ttf" },
];

export async function loadShareImageFonts(): Promise<LoadedFont[]> {
  const fonts = await Promise.all(
    FONT_SPECS.map(async (spec) => {
      const data = await loadLocalFont(spec.path);
      // Fail loudly and at build time if a font didn't actually load —
      // the whole point of this file existing is to stop share images from
      // silently falling back to the default sans again.
      if (!data || data.byteLength === 0) {
        throw new Error(
          `[ogFonts] ${spec.name} ${spec.weight} loaded as an empty buffer from ${spec.path} — the font file is missing or corrupt.`
        );
      }
      return { name: spec.name, data, weight: spec.weight, style: "normal" as const };
    })
  );
  return fonts;
}
