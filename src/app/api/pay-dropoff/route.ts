import { NextRequest, NextResponse } from "next/server";

const DEFAULT_CHECKOUT_DROPOFF_GROUP_ID = "206732791623190341";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * POST /api/pay-dropoff
 *
 * Adds a newly created /pay account to the MailerLite Checkout Drop-Off group.
 * MailerLite waits 24 hours before sending the check-in email, and
 * mailerlite-paid-sync removes the subscriber from this group immediately on
 * purchase so paying users never receive the drop-off email.
 *
 * Fails open so it never blocks or slows down checkout.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const email =
    typeof (body as { email?: unknown })?.email === "string"
      ? (body as { email: string }).email.trim().toLowerCase()
      : "";

  if (!email || !EMAIL_REGEX.test(email)) {
    return NextResponse.json({ ok: false, error: "invalid_email" }, { status: 400 });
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
        email,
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
