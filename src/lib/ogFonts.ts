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
// Each `fetch(new URL('./literal/path.ttf', import.meta.url))` call below
// MUST write its path as a literal string directly in that expression, not
// through a shared helper taking a path parameter — Next's bundler only
// intercepts and bundles this pattern via static analysis of the literal
// at its exact call site. Routing it through a variable (an earlier
// version of this file did exactly that) means the literal fetch runs
// against a real file:// URL at runtime instead, which Node's fetch
// doesn't support ("[TypeError: fetch failed] ... not implemented...
// yet...") — that's what broke the previous deploy. This also has no
// network dependency: an even earlier version fetched these fonts from
// Google Fonts at what turned out to be build time, which failed outright
// for a different reason.
//
// The `name`/`weight` values registered here are what Satori actually
// matches against each element's `fontFamily`/`fontWeight` CSS — not the
// font file's own internal name-table metadata (which is stale/wrong on
// the instanced files, e.g. still says "Cormorant Garamond Light" for the
// Regular instance; harmless, since it's never read for this).

export type LoadedFont = {
  name: string;
  data: ArrayBuffer;
  weight: 300 | 400 | 500 | 600 | 700;
  style: "normal";
};

function assertLoaded(name: string, weight: number, data: ArrayBuffer): ArrayBuffer {
  // Fail loudly and at build time if a font didn't actually load — the
  // whole point of this file existing is to stop share images from
  // silently falling back to the default sans again.
  if (!data || data.byteLength === 0) {
    throw new Error(`[ogFonts] ${name} ${weight} loaded as an empty buffer — the font file is missing or corrupt.`);
  }
  return data;
}

export async function loadShareImageFonts(): Promise<LoadedFont[]> {
  const [cormorantLight, cormorantRegular, dmMono, outfit] = await Promise.all([
    fetch(new URL("../app/fonts/og/CormorantGaramond-Light.ttf", import.meta.url)).then((r) => r.arrayBuffer()),
    fetch(new URL("../app/fonts/og/CormorantGaramond-Regular.ttf", import.meta.url)).then((r) => r.arrayBuffer()),
    fetch(new URL("../app/fonts/og/DMMono-Regular.ttf", import.meta.url)).then((r) => r.arrayBuffer()),
    fetch(new URL("../app/fonts/og/Outfit-Regular.ttf", import.meta.url)).then((r) => r.arrayBuffer()),
  ]);

  return [
    {
      name: "Cormorant Garamond",
      weight: 300,
      style: "normal",
      data: assertLoaded("Cormorant Garamond", 300, cormorantLight),
    },
    {
      name: "Cormorant Garamond",
      weight: 400,
      style: "normal",
      data: assertLoaded("Cormorant Garamond", 400, cormorantRegular),
    },
    { name: "DM Mono", weight: 400, style: "normal", data: assertLoaded("DM Mono", 400, dmMono) },
    { name: "Outfit", weight: 400, style: "normal", data: assertLoaded("Outfit", 400, outfit) },
  ];
}
