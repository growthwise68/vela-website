import {
  RC_REFERRAL_WEB_PURCHASE_URL,
  RC_WEB_PURCHASE_URL,
  type PayAttribution,
} from "./config";
import { normalizeReferralCode } from "@/lib/referral/code";
import { findCreatorByCode } from "./creators";

function setUtmIfPresent(url: URL, key: string, value?: string): void {
  const trimmed = value?.trim();
  if (trimmed) {
    url.searchParams.set(key, trimmed);
  }
}

export type CheckoutIdentity = {
  appUserId?: string | null;
  email?: string | null;
};

/**
 * RC Web Purchase Link with optional identified appUserId path segment,
 * email prefill, and allow-listed checkout attribution merged onto the query.
 * Visitor utm_content is forwarded when present; otherwise ref becomes utm_content.
 */
export function buildRevenueCatCheckoutUrl(
  attribution: PayAttribution = {},
  baseUrl: string = RC_WEB_PURCHASE_URL,
  identity?: CheckoutIdentity
): string {
  const trimmedBase = baseUrl.trim();
  if (!trimmedBase) {
    return "";
  }

  const url = new URL(trimmedBase);

  const appUserId = identity?.appUserId?.trim();
  if (appUserId) {
    const cleanPath = url.pathname.replace(/\/+$/, "");
    url.pathname = `${cleanPath}/${encodeURIComponent(appUserId)}`;
  }

  const email = identity?.email?.trim();
  if (email) {
    url.searchParams.set("email", email);
  }

  setUtmIfPresent(url, "utm_source", attribution.utm_source);
  setUtmIfPresent(url, "utm_medium", attribution.utm_medium);
  setUtmIfPresent(url, "utm_campaign", attribution.utm_campaign);
  setUtmIfPresent(url, "utm_term", attribution.utm_term);

  const visitorContent = attribution.utm_content?.trim();
  const ref = attribution.ref?.trim();
  if (visitorContent) {
    url.searchParams.set("utm_content", visitorContent);
  } else if (ref) {
    url.searchParams.set("utm_content", ref);
  }

  return url.toString();
}

/**
 * Routes referred visitors (with a valid 6-char crew code or a registered
 * creator code) to the 30-day trial RevenueCat Web Purchase Link; otherwise
 * falls back to standard checkout.
 */
export function buildReferralCheckoutUrl(
  attribution: PayAttribution = {},
  identity?: CheckoutIdentity
): string {
  const validCode =
    normalizeReferralCode(attribution.ref) ??
    findCreatorByCode(attribution.ref)?.code ??
    null;
  if (validCode && RC_REFERRAL_WEB_PURCHASE_URL) {
    return buildRevenueCatCheckoutUrl(
      { ...attribution, ref: validCode },
      RC_REFERRAL_WEB_PURCHASE_URL,
      identity
    );
  }
  return buildRevenueCatCheckoutUrl(attribution, RC_WEB_PURCHASE_URL, identity);
}
