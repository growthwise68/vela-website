// Single source of truth for the Founding Crew closing date — change this
// one date to change every "closes 31 January 2027" mention on the site.
export const FOUNDING_CLOSES = "31 January 2027";
// Short form for tight spaces only (the /pricing plan badge) — every other
// mention (the "Join by…" line, the FAQ, meta description, JSON-LD,
// llms.txt) uses the full FOUNDING_CLOSES above.
export const FOUNDING_CLOSES_SHORT = "31 Jan";
// ISO form for structured data (Offer.priceValidUntil).
export const FOUNDING_CLOSES_ISO = "2027-01-31";

// Offer stops at 1 February 2027 00:00 UTC. Pages that show Founding Crew
// must compute this fresh per render (not cache it in a module-level
// constant) and set a revalidate interval of at least daily so the
// cutover actually takes effect on the day, with no redeploy needed.
const FOUNDING_CUTOFF_UTC = Date.UTC(2027, 1, 1, 0, 0, 0);

export function isFoundingCrewActive(now: Date = new Date()): boolean {
  return now.getTime() < FOUNDING_CUTOFF_UTC;
}

// TODO(2027-02-01): public/llms.txt is a static file, not a page — it does
// NOT switch off on its own the way the pages that import this file do.
// Once Founding Crew closes, manually remove its mention from the Pricing
// line in public/llms.txt (and from this reminder once that's done).
