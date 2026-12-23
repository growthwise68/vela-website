export type CreatorProfile = {
  /** URL-safe, uppercase creator code (used in /p/[code] and ?ref=). */
  code: string;
  /** Public name shown on the co-branded checkout banner. */
  displayName: string;
  /** Optional custom banner headline overriding the default "+2 Extra Weeks Free" line. */
  offerHeadline?: string;
};

/**
 * Founding creator / influencer partner registry.
 * Add each signed creator here so their short link (velaforcrew.com/p/<code>)
 * unlocks the co-branded extended-trial banner and routes to the 30-day trial checkout.
 */
export const CREATORS: readonly CreatorProfile[] = [
  // Example template — replace or add real partners below:
  // {
  //   code: "CAPTAINALEX",
  //   displayName: "Captain Alex",
  // },
  {
    code: "FOUNDINGEXAMPLE",
    displayName: "Example Partner",
    offerHeadline: "Example Partner's Exclusive Offer · +2 Extra Weeks Free",
  },
];

export function normalizeCreatorCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "");
  return cleaned.length > 0 ? cleaned : null;
}

export function findCreatorByCode(raw: unknown): CreatorProfile | null {
  const normalized = normalizeCreatorCode(raw);
  if (!normalized) return null;
  return CREATORS.find((c) => c.code.toUpperCase() === normalized) ?? null;
}

export function getCreatorOfferHeadline(creator: CreatorProfile): string {
  return (
    creator.offerHeadline?.trim() ||
    `${creator.displayName}'s Exclusive Offer · +2 Extra Weeks Free`
  );
}
