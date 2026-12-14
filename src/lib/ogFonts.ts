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
// Reads these via fs.readFile + a real filesystem path, NOT
// fetch(new URL('./font.ttf', import.meta.url)) — that's Next's documented
// pattern for local fonts in opengraph-image routes, but it only works for
// a DYNAMICALLY rendered route. These routes have no params, so Next
// statically prerenders them at build time; webpack still rewrites the
// literal `new URL(...)` into a bundled asset reference
// (/_next/static/media/Font.<hash>.ttf), but during that static-prerender
// build step there's no request origin to resolve a root-relative URL
// against, so Node's fetch throws "Failed to parse URL" on exactly that
// path. Reading the file straight off disk has no such origin dependency,
// and process.cwd() is the project root both at build time (where these
// routes actually run, since nothing here has dynamic params) and if a
// route here were ever made dynamic later.
//
// An earlier version of this file routed every font through a shared
// helper taking a path parameter, which broke a different Next-specific
// optimization (the literal-path requirement above) and fetched from a
// literal file:// URL at runtime instead, which Node's fetch doesn't
// support either. fs.readFile has neither failure mode.
//
// The `name`/`weight` values registered here are what Satori actually
// matches against each element's `fontFamily`/`fontWeight` CSS — not the
// font file's own internal name-table metadata (which is stale/wrong on
// the instanced files, e.g. still says "Cormorant Garamond Light" for the
// Regular instance; harmless, since it's never read for this).

import { readFile } from "node:fs/promises";
import path from "node:path";

export type LoadedFont = {
  name: string;
  data: ArrayBuffer;
  weight: 300 | 400 | 500 | 600 | 700;
  style: "normal";
};

function toArrayBuffer(buffer: Buffer): ArrayBuffer {
  return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
}

async function loadFont(name: string, weight: LoadedFont["weight"], fileName: string): Promise<LoadedFont> {
  const filePath = path.join(process.cwd(), "src/app/fonts/og", fileName);
  const buffer = await readFile(filePath);
  if (!buffer || buffer.byteLength === 0) {
    // Fail loudly and at build time if a font didn't actually load — the
    // whole point of this file existing is to stop share images from
    // silently falling back to the default sans again.
    throw new Error(`[ogFonts] ${name} ${weight} loaded as an empty buffer from ${filePath}.`);
  }
  return { name, weight, style: "normal", data: toArrayBuffer(buffer) };
}

export async function loadShareImageFonts(): Promise<LoadedFont[]> {
  return Promise.all([
    loadFont("Cormorant Garamond", 300, "CormorantGaramond-Light.ttf"),
    loadFont("Cormorant Garamond", 400, "CormorantGaramond-Regular.ttf"),
    loadFont("DM Mono", 400, "DMMono-Regular.ttf"),
    loadFont("Outfit", 400, "Outfit-Regular.ttf"),
  ]);
}
