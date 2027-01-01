import { NextRequest, NextResponse } from "next/server";
import {
  getClientIp,
  referralRemindEmailLimiter,
  referralRemindIpLimiter,
} from "@/lib/rate-limit";
import { buildJoinUrl, normalizeReferralCode } from "@/lib/referral/code";
import {
  findCreatorByCode,
  normalizeCreatorCode,
  type CreatorProfile,
} from "@/lib/pay/creators";
import { buildCreatorShareUrl } from "@/lib/pay/creator-partner";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_BODY_BYTES = 4096;

async function resolveActiveCreatorForRemind(
  code: string
): Promise<{ ok: true; creator: CreatorProfile | null } | { ok: false; status: 502 }> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("creators")
        .select("code, display_name")
        .eq("code", code)
        .eq("active", true)
        .maybeSingle();
      if (error) {
        return { ok: false, status: 502 };
      }
      if (data) {
        return {
          ok: true,
          creator: {
            code: data.code,
            displayName: data.display_name,
          },
        };
      }
    } catch {
      return { ok: false, status: 502 };
    }
  }
  return { ok: true, creator: findCreatorByCode(code) };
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
  const kind = body.kind === "creator" ? "creator" : "crew";

  if (kind === "creator") {
    const creatorCode = normalizeCreatorCode(body.code);
    if (!EMAIL_RE.test(email) || !creatorCode || creatorCode.length > 32) {
      return NextResponse.json(
        { error: "invalid_email_or_code" },
        { status: 400 }
      );
    }

    const ip = getClientIp(req);
    const now = Date.now();
    if (
      referralRemindIpLimiter.isLimited(ip, now) ||
      referralRemindEmailLimiter.isLimited(email, now)
    ) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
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

    const resolved = await resolveActiveCreatorForRemind(creatorCode);
    if (!resolved.ok) {
      return NextResponse.json(
        { error: "code_validation_failed" },
        { status: resolved.status }
      );
    }
    const creator = resolved.creator;
    if (!creator) {
      return NextResponse.json(
        { error: "invalid_email_or_code" },
        { status: 400 }
      );
    }

    const sendNow = Date.now();
    if (
      referralRemindIpLimiter.isLimited(ip, sendNow) ||
      referralRemindEmailLimiter.isLimited(email, sendNow)
    ) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    }
    referralRemindIpLimiter.record(ip, sendNow);
    referralRemindEmailLimiter.record(email, sendNow);

    const partnerUrl = buildCreatorShareUrl(creator.code);
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email],
        subject: `Your 30-day VÉLA trial with ${creator.displayName} (Code ${creator.code})`,
        text: `Here is your 30-day free trial link for VÉLA via ${creator.displayName}:\n\n${partnerUrl}\n\nYour partner code (${creator.code}) is already applied.\n\n— VÉLA (Built by crew, for crew)`,
      }),
    });

    if (!res.ok) {
      return NextResponse.json({ error: "email_send_failed" }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  }

  const code = normalizeReferralCode(body.code);

  if (!EMAIL_RE.test(email) || !code) {
    return NextResponse.json(
      { error: "invalid_email_or_code" },
      { status: 400 }
    );
  }

  const ip = getClientIp(req);
  const now = Date.now();
  if (
    referralRemindIpLimiter.isLimited(ip, now) ||
    referralRemindEmailLimiter.isLimited(email, now)
  ) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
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

  const sendNow = Date.now();
  if (
    referralRemindIpLimiter.isLimited(ip, sendNow) ||
    referralRemindEmailLimiter.isLimited(email, sendNow)
  ) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }
  referralRemindIpLimiter.record(ip, sendNow);
  referralRemindEmailLimiter.record(email, sendNow);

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
