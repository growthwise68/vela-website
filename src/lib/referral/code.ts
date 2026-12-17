export const REFERRAL_CODE_REGEX = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/;

export const WALLET_CONFIG = {
  applePassTypeId: "pass.com.velaforcrew.vela.invite",
  googleIssuerId: "3388000000023254704",
} as const;

export function normalizeReferralCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  return REFERRAL_CODE_REGEX.test(cleaned) ? cleaned : null;
}

export function buildJoinUrl(
  code: string,
  origin: string = "https://velaforcrew.com"
): string {
  const cleanOrigin = origin.replace(/\/+$/, "");
  return `${cleanOrigin}/join/${encodeURIComponent(code)}`;
}

export function buildWhatsAppShareUrl(
  code: string,
  origin: string = "https://velaforcrew.com"
): string {
  const joinUrl = buildJoinUrl(code, origin);
  const text = encodeURIComponent(
    `Try VÉLA free for 30 days (instead of 14) with my crew code ${code}: ${joinUrl}`
  );
  return `https://wa.me/?text=${text}`;
}
