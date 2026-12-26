import { NextRequest, NextResponse } from "next/server";

const DEFAULT_CHECKOUT_DROPOFF_GROUP_ID = "206732791623190341";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_BODY_BYTES = 4096;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 10;

const ipBuckets = new Map<string, number[]>();

export function resetPayDropoffRateLimitForTests(): void {
  ipBuckets.clear();
}

function getClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

function isRateLimited(ip: string, now: number): boolean {
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const active = (ipBuckets.get(ip) ?? []).filter((ts) => ts > cutoff);
  if (active.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipBuckets.set(ip, active);
    return true;
  }
  active.push(now);
  ipBuckets.set(ip, active);
  return false;
}

/**
 * POST /api/pay-dropoff
 *
 * Adds a newly created /pay account to the MailerLite Checkout Drop-Off group.
 * MailerLite waits 24 hours before sending the check-in email, and
 * mailerlite-paid-sync removes the subscriber from this group immediately on
 * purchase so paying users never receive the drop-off email.
 *
 * Requires a valid Firebase ID token matching the submitted email.
 * Fails open on MailerLite errors so it never blocks checkout.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  if (isRateLimited(getClientIp(req), Date.now())) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    return NextResponse.json({ ok: false, error: "payload_too_large" }, { status: 413 });
  }

  const authHeader = req.headers.get("authorization") ?? "";
  const idToken = authHeader.match(/^Bearer\s+(\S+)$/i)?.[1] ?? "";
  if (!idToken) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const firebaseApiKey =
    process.env.FIREBASE_WEB_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() ||
    "";
  if (!firebaseApiKey) {
    return NextResponse.json({ ok: false, error: "auth_unconfigured" }, { status: 503 });
  }

  let verifiedEmail = "";
  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!lookupRes.ok) {
      return NextResponse.json({ ok: false, error: "invalid_token" }, { status: 401 });
    }
    const lookupJson = (await lookupRes.json().catch(() => null)) as {
      users?: Array<{ email?: unknown }>;
    } | null;
    const rawVerified = lookupJson?.users?.[0]?.email;
    verifiedEmail =
      typeof rawVerified === "string" ? rawVerified.trim().toLowerCase() : "";
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_token" }, { status: 401 });
  }

  if (!verifiedEmail) {
    return NextResponse.json({ ok: false, error: "invalid_token" }, { status: 401 });
  }

  const email =
    typeof (body as { email?: unknown })?.email === "string"
      ? (body as { email: string }).email.trim().toLowerCase()
      : "";

  if (!email || !EMAIL_REGEX.test(email)) {
    return NextResponse.json({ ok: false, error: "invalid_email" }, { status: 400 });
  }

  if (email !== verifiedEmail) {
    return NextResponse.json({ ok: false, error: "email_mismatch" }, { status: 403 });
  }

  const apiKey = process.env.MAILERLITE_API_KEY?.trim() ?? "";
  if (!apiKey) {
    console.warn("[pay-dropoff] MAILERLITE_API_KEY not set — skipping");
    return NextResponse.json({ ok: false, skipped: true }, { status: 200 });
  }

  const groupId =
    process.env.MAILERLITE_CHECKOUT_DROPOFF_GROUP_ID?.trim() ||
    DEFAULT_CHECKOUT_DROPOFF_GROUP_ID;

  try {
    const res = await fetch("https://connect.mailerlite.com/api/subscribers", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        email: verifiedEmail,
        status: "active",
        groups: [groupId],
      }),
    });

    if (!res.ok) {
      await res.json().catch(() => ({}));
      console.error(`[pay-dropoff] MailerLite HTTP ${res.status}`);
      return NextResponse.json({ ok: false, status: res.status }, { status: 200 });
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error(`[pay-dropoff] MailerLite request failed: ${msg}`);
    return NextResponse.json({ ok: false, error: "upstream_failed" }, { status: 200 });
  }
}
