import { NextRequest, NextResponse } from "next/server";
import { findCreatorByCode } from "@/lib/pay/creators";
import { buildJoinUrl, normalizeReferralCode } from "@/lib/referral/code";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_BODY_BYTES = 4096;
const IP_WINDOW_MS = 15 * 60 * 1000;
const IP_MAX_SENDS = 3;
const EMAIL_WINDOW_MS = 60 * 60 * 1000;
const EMAIL_MAX_SENDS = 1;

const ipBuckets = new Map<string, number[]>();
const emailBuckets = new Map<string, number[]>();

export function resetReferralRemindRateLimitForTests(): void {
  ipBuckets.clear();
  emailBuckets.clear();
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

function getAllowedProductionOrigins(): Set<string> {
  const allowed = new Set<string>(["https://velaforcrew.com"]);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (siteUrl) {
    try {
      allowed.add(new URL(siteUrl).origin);
    } catch {
      // Ignore malformed NEXT_PUBLIC_SITE_URL.
    }
  }
  return allowed;
}

function pruneBucket(
  buckets: Map<string, number[]>,
  key: string,
  windowMs: number,
  now: number
): number[] {
  const cutoff = now - windowMs;
  const active = (buckets.get(key) ?? []).filter((ts) => ts > cutoff);
  buckets.set(key, active);
  return active;
}

export async function POST(req: NextRequest) {
  if (process.env.VERCEL_ENV === "production") {
    const origin = req.headers.get("origin")?.trim() ?? "";
    if (!origin || !getAllowedProductionOrigins().has(origin)) {
      return NextResponse.json({ error: "forbidden_origin" }, { status: 403 });
    }
  }

  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
  }

  let body: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(rawBody);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      body = parsed as Record<string, unknown>;
    }
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const creator = findCreatorByCode(body.code);
  const code = creator ? creator.code : normalizeReferralCode(body.code);

  if (!EMAIL_RE.test(email) || !code) {
    return NextResponse.json(
      { error: "invalid_email_or_code" },
      { status: 400 }
    );
  }

  const now = Date.now();
  const ip = getClientIp(req);
  const activeIp = pruneBucket(ipBuckets, ip, IP_WINDOW_MS, now);
  const activeEmail = pruneBucket(emailBuckets, email, EMAIL_WINDOW_MS, now);
  if (activeIp.length >= IP_MAX_SENDS || activeEmail.length >= EMAIL_MAX_SENDS) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }
  activeIp.push(now);
  activeEmail.push(now);

  if (!creator) {
    const referralApiBase = (
      process.env.VELA_REFERRAL_API_URL ||
      process.env.NEXT_PUBLIC_VELA_REFERRAL_API_URL ||
      ""
    )
      .trim()
      .replace(/\/+$/, "");
    if (!referralApiBase) {
      return NextResponse.json(
        { error: "referral_unconfigured" },
        { status: 503 }
      );
    }

    let validateRes: Response;
    try {
      validateRes = await fetch(
        `${referralApiBase}/validate?code=${encodeURIComponent(code)}`
      );
    } catch {
      return NextResponse.json(
        { error: "code_validation_failed" },
        { status: 502 }
      );
    }

    if (!validateRes.ok) {
      if (validateRes.status === 404 || validateRes.status === 400) {
        return NextResponse.json(
          { error: "invalid_email_or_code" },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: "code_validation_failed" },
        { status: 502 }
      );
    }

    const data = (await validateRes.json().catch(() => null)) as {
      valid?: unknown;
    } | null;
    if (data?.valid !== true) {
      return NextResponse.json(
        { error: "invalid_email_or_code" },
        { status: 400 }
      );
    }
  }

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail =
    process.env.REFERRAL_FROM_EMAIL?.trim() || "VÉLA <founder@velaforcrew.com>";

  if (!resendApiKey) {
    return NextResponse.json(
      { error: "email_unconfigured" },
      { status: 503 }
    );
  }

  const joinUrl = buildJoinUrl(code);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [email],
      subject: `Your 30-day VÉLA crew trial (Code ${code})`,
      text: `Here is your 30-day free trial link for VÉLA:\n\n${joinUrl}\n\nYour crew code (${code}) is already applied.\n\n— VÉLA (Built by crew, for crew)`,
    }),
  });

  if (!res.ok) {
    return NextResponse.json({ error: "email_send_failed" }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
