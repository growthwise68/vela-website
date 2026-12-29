import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getClientIp, visitIpLimiter } from "@/lib/rate-limit";

const VALID_PATHWAYS = new Set([
  "web_paid_first",
  "crew_referral",
  "creator_affiliate",
]);
const MAX_BODY_BYTES = 2048;

function clamp(value: unknown, maxLen: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

/**
 * POST /api/visit
 *
 * Lightweight, privacy-safe first-touch visit counter for /pay, /join/[code],
 * and /p/[code]. Stores zero IP addresses, zero cookies, and zero PII — only a
 * daily rotating SHA-256 hash for approximate unique-visit counts.
 * Always fails open on storage errors so checkout is never blocked.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!visitIpLimiter.consume(getClientIp(req))) {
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

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const pathway = clamp(body.pathway, 32);
  if (!pathway || !VALID_PATHWAYS.has(pathway)) {
    return NextResponse.json({ ok: false, error: "invalid_pathway" }, { status: 400 });
  }

  const path = clamp(body.path, 200);
  if (!path || !path.startsWith("/")) {
    return NextResponse.json({ ok: false, error: "invalid_path" }, { status: 400 });
  }

  const sessionSeed = clamp(body.sessionSeed, 128);
  if (!sessionSeed) {
    return NextResponse.json({ ok: false, error: "missing_seed" }, { status: 400 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "") || "";
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json({ ok: false, skipped: true }, { status: 200 });
  }

  const visitDay = new Date().toISOString().slice(0, 10);
  const userAgent = (req.headers.get("user-agent") ?? "").slice(0, 200);
  const visitorDayHash = createHash("sha256")
    .update(`${visitDay}|${sessionSeed}|${userAgent}`)
    .digest("hex");

  const row = {
    visit_day: visitDay,
    pathway,
    path,
    ref_code: clamp(body.refCode, 64),
    utm_source: clamp(body.utmSource, 100),
    utm_medium: clamp(body.utmMedium, 100),
    utm_campaign: clamp(body.utmCampaign, 120),
    visitor_day_hash: visitorDayHash,
  };

  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/web_page_visits`, {
      method: "POST",
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify(row),
    });
    if (!res.ok) {
      return NextResponse.json({ ok: false, status: res.status }, { status: 200 });
    }
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json({ ok: false, error: "upstream_failed" }, { status: 200 });
  }
}
