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
export const ATTRIBUTION_TTL_DAYS = 30;
export const ATTRIBUTION_TTL_MS = ATTRIBUTION_TTL_DAYS * 24 * 60 * 60 * 1000;

type StoredAttributionEnvelope = {
  attribution: PayAttribution;
  expiresAt: number;
};

function parseStoredAttribution(raw: string): {
  value: PayAttribution;
  expired: boolean;
} {
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { value: {}, expired: false };
  }
  const record = parsed as Record<string, unknown>;
  if ("expiresAt" in record && "attribution" in record) {
    const expiresAt = Number(record.expiresAt);
    if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
      return { value: {}, expired: true };
    }
    if (
      !record.attribution ||
      typeof record.attribution !== "object" ||
      Array.isArray(record.attribution)
    ) {
      return { value: {}, expired: false };
    }
    return {
      value: pickAttributionFromJsonBody(
        record.attribution as Record<string, unknown>
      ),
      expired: false,
    };
  }
  // Backward compatibility for legacy un-enveloped sessionStorage values.
  return { value: pickAttributionFromJsonBody(record), expired: false };
}

function clearStorageKey(storage: Storage): void {
  try {
    storage.removeItem(ATTRIBUTION_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function hasAttribution(attribution: PayAttribution): boolean {
  return ATTRIBUTION_PARAM_KEYS.some((key) => Boolean(attribution[key]?.trim()));
}

export function readStoredAttribution(): PayAttribution {
  if (typeof window === "undefined") {
    return {};
  }
  const stores: Storage[] = [];
  try {
    stores.push(window.localStorage);
  } catch {
    // localStorage may be blocked in restricted contexts.
  }
  try {
    stores.push(window.sessionStorage);
  } catch {
    // sessionStorage may be blocked in restricted contexts.
  }

  for (const store of stores) {
    try {
      const raw = store.getItem(ATTRIBUTION_STORAGE_KEY);
      if (!raw) continue;
      const { value, expired } = parseStoredAttribution(raw);
      if (expired) {
        for (const s of stores) clearStorageKey(s);
        return {};
      }
      if (hasAttribution(value)) {
        return value;
      }
    } catch {
      // Ignore malformed JSON or storage errors and check next store.
    }
  }
  return {};
}

export function writeStoredAttribution(attribution: PayAttribution): void {
  if (typeof window === "undefined" || !hasAttribution(attribution)) {
    return;
  }
  const clean = pickAttributionFromSearchParams(
    attribution as Record<string, string | string[] | undefined>
  );
  if (!hasAttribution(clean)) return;

  const envelope: StoredAttributionEnvelope = {
    attribution: clean,
    expiresAt: Date.now() + ATTRIBUTION_TTL_MS,
  };
  const serialized = JSON.stringify(envelope);

  try {
    window.localStorage.setItem(ATTRIBUTION_STORAGE_KEY, serialized);
    return;
  } catch {
    // Fall back to sessionStorage if localStorage is unavailable or full.
  }
  try {
    window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage errors (e.g., private browsing / disabled storage).
  }
}

/**
 * Captures allow-listed UTM and referral parameters from the current page URL
 * into localStorage (with a 30-day expiry, falling back to sessionStorage)
 * so they survive tab closes and navigation to /pay or /early-access.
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
