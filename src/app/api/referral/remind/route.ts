import { NextRequest, NextResponse } from "next/server";
import { buildJoinUrl, normalizeReferralCode } from "@/lib/referral/code";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  let body: Record<string, unknown> = {};
  try {
    const parsed: unknown = await req.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      body = parsed as Record<string, unknown>;
    }
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const code = normalizeReferralCode(body.code);

  if (!EMAIL_RE.test(email) || !code) {
    return NextResponse.json(
      { error: "invalid_email_or_code" },
      { status: 400 }
    );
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
