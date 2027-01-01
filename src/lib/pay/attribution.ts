import {
  ATTRIBUTION_PARAM_KEYS,
  WAITLIST_ATTRIBUTION_PARAM_KEYS,
  type PayAttribution,
} from "./config";
import { normalizeReferralCode } from "@/lib/referral/code";
import { findCreatorByCode, normalizeCreatorCode } from "@/lib/pay/creators";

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
export const ATTRIBUTION_UPDATED_EVENT = "vela:attribution-updated";
export const ATTRIBUTION_TTL_DAYS = 30;
export const ATTRIBUTION_TTL_MS = ATTRIBUTION_TTL_DAYS * 24 * 60 * 60 * 1000;

const REFERRAL_RETURN_PATH_RE = /^\/(join|p)\/[A-Za-z0-9_-]+$/;

export function isValidReferralReturnPath(value: unknown): value is string {
  return (
    typeof value === "string" && REFERRAL_RETURN_PATH_RE.test(value.trim())
  );
}

type StoredAttributionEnvelope = {
  attribution: PayAttribution;
  expiresAt: number;
  referralPath?: string;
};

function parseStoredAttribution(raw: string): {
  value: PayAttribution;
  expired: boolean;
  referralPath?: string;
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
    const referralPath = isValidReferralReturnPath(record.referralPath)
      ? record.referralPath.trim()
      : undefined;
    return {
      value: pickAttributionFromJsonBody(
        record.attribution as Record<string, unknown>
      ),
      expired: false,
      ...(referralPath ? { referralPath } : {}),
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

export function readStoredReferralPath(): string | undefined {
  if (typeof window === "undefined") {
    return undefined;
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
      const { referralPath, expired } = parseStoredAttribution(raw);
      if (expired) {
        for (const s of stores) clearStorageKey(s);
        return undefined;
      }
      if (referralPath) {
        return referralPath;
      }
    } catch {
      // Ignore malformed JSON or storage errors and check next store.
    }
  }
  return undefined;
}

export function writeStoredAttribution(
  attribution: PayAttribution,
  options?: { referralPath?: string }
): void {
  if (typeof window === "undefined" || !hasAttribution(attribution)) {
    return;
  }
  const clean = pickAttributionFromSearchParams(
    attribution as Record<string, string | string[] | undefined>
  );
  if (!hasAttribution(clean)) return;

  const prevAttribution = readStoredAttribution();
  const prevReferralPath = readStoredReferralPath();
  const referralPath = isValidReferralReturnPath(options?.referralPath)
    ? options.referralPath.trim()
    : clean.ref && clean.ref === prevAttribution.ref
      ? prevReferralPath
      : undefined;

  const changed =
    referralPath !== prevReferralPath ||
    ATTRIBUTION_PARAM_KEYS.some((key) => clean[key] !== prevAttribution[key]);

  const envelope: StoredAttributionEnvelope = {
    attribution: clean,
    expiresAt: Date.now() + ATTRIBUTION_TTL_MS,
    ...(referralPath ? { referralPath } : {}),
  };
  const serialized = JSON.stringify(envelope);

  let wrote = false;
  try {
    window.localStorage.setItem(ATTRIBUTION_STORAGE_KEY, serialized);
    wrote = true;
  } catch {
    // Fall back to sessionStorage if localStorage is unavailable or full.
  }
  if (!wrote) {
    try {
      window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, serialized);
      wrote = true;
    } catch {
      // Ignore storage errors (e.g., private browsing / disabled storage).
    }
  }
  if (wrote && changed) {
    try {
      window.dispatchEvent(new Event(ATTRIBUTION_UPDATED_EVENT));
    } catch {
      // Ignore dispatch errors in restricted environments.
    }
  }
}

export type ReferralLaneTarget = {
  active: boolean;
  href: string;
  code?: string;
};

export function resolveReferralLaneTarget(
  pathname: string | null | undefined,
  stored: { attribution?: PayAttribution; referralPath?: string } = {}
): ReferralLaneTarget {
  if (pathname?.startsWith("/join/")) {
    const seg = pathname.slice("/join/".length).split("/")[0] ?? "";
    const code = normalizeReferralCode(seg);
    if (code) return { active: true, href: "#checkout", code };
  }
  if (pathname?.startsWith("/p/")) {
    const seg = pathname.slice("/p/".length).split("/")[0] ?? "";
    const code = normalizeCreatorCode(seg);
    if (code && code.length <= 32) {
      return { active: true, href: "#checkout", code };
    }
  }
  const rawRef = stored.attribution?.ref?.trim();
  if (!rawRef) {
    return {
      active: false,
      href: pathname === "/pricing" ? "#download" : "/#download",
    };
  }
  const returnHref = isValidReferralReturnPath(stored.referralPath)
    ? stored.referralPath.trim()
    : findCreatorByCode(rawRef)
      ? `/p/${rawRef.toLowerCase()}`
      : normalizeReferralCode(rawRef)
        ? `/join/${normalizeReferralCode(rawRef)}`
        : `/p/${rawRef.toLowerCase()}`;
  return { active: true, href: returnHref, code: rawRef.toUpperCase() };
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
