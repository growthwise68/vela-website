import {
  ATTRIBUTION_PARAM_KEYS,
  WAITLIST_ATTRIBUTION_PARAM_KEYS,
  type PayAttribution,
} from "./config";

export type SearchParamsLike =
  | URLSearchParams
  | { get(name: string): string | null }
  | Record<string, string | string[] | undefined>;

export function pickAttributionFromSearchParams(
  params: SearchParamsLike
): PayAttribution {
  const out: PayAttribution = {};
  const get = (key: string): string | undefined => {
    if (typeof (params as { get?: unknown }).get === "function") {
      const v = (params as { get(name: string): string | null }).get(key);
      return v && v.trim() ? v.trim() : undefined;
    }
    const raw = (params as Record<string, string | string[] | undefined>)[key];
    if (Array.isArray(raw)) return raw[0]?.trim() || undefined;
    return raw?.trim() || undefined;
  };

  for (const key of ATTRIBUTION_PARAM_KEYS) {
    const value = get(key);
    if (value) out[key] = value;
  }
  return out;
}

export function attributionToQuery(attribution: PayAttribution): string {
  const q = new URLSearchParams();
  for (const key of ATTRIBUTION_PARAM_KEYS) {
    const value = attribution[key];
    if (value) q.set(key, value);
  }
  return q.toString();
}

/** First-touch waitlist columns (null when the visit had no tag for that key). */
export function attributionToWaitlistColumns(
  attribution: PayAttribution
): Record<(typeof WAITLIST_ATTRIBUTION_PARAM_KEYS)[number], string | null> {
  const out = {} as Record<
    (typeof WAITLIST_ATTRIBUTION_PARAM_KEYS)[number],
    string | null
  >;
  for (const key of WAITLIST_ATTRIBUTION_PARAM_KEYS) {
    const value = attribution[key]?.trim();
    out[key] = value ? value : null;
  }
  return out;
}

export function pickAttributionFromJsonBody(
  body: Record<string, unknown>
): PayAttribution {
  const record: Record<string, string | string[] | undefined> = {};
  for (const key of ATTRIBUTION_PARAM_KEYS) {
    const raw = body[key];
    if (typeof raw === "string") {
      record[key] = raw;
    }
  }
  return pickAttributionFromSearchParams(record);
}

export const ATTRIBUTION_STORAGE_KEY = "vela_attribution_v1";

export function hasAttribution(attribution: PayAttribution): boolean {
  return ATTRIBUTION_PARAM_KEYS.some((key) => Boolean(attribution[key]?.trim()));
}

export function readStoredAttribution(): PayAttribution {
  if (typeof window === "undefined") {
    return {};
  }
  try {
    const raw = window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    return pickAttributionFromJsonBody(parsed as Record<string, unknown>);
  } catch {
    return {};
  }
}

export function writeStoredAttribution(attribution: PayAttribution): void {
  if (typeof window === "undefined" || !hasAttribution(attribution)) {
    return;
  }
  try {
    const clean = pickAttributionFromSearchParams(
      attribution as Record<string, string | string[] | undefined>
    );
    if (!hasAttribution(clean)) return;
    window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage errors (e.g., private browsing / disabled sessionStorage).
  }
}

/**
 * Captures allow-listed UTM and referral parameters from the current page URL
 * into sessionStorage so they survive client navigation to /pay or /early-access.
 */
export function captureAttributionFromLocation(
  search: string = typeof window !== "undefined" ? window.location.search : ""
): PayAttribution {
  const attribution = pickAttributionFromSearchParams(new URLSearchParams(search));
  if (hasAttribution(attribution)) {
    writeStoredAttribution(attribution);
    return attribution;
  }
  return readStoredAttribution();
}
