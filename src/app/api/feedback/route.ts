import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

/**
 * POST /api/feedback
 *
 * Backs the /feedback end-of-trial survey. The client generates a UUID on
 * load and sends it with every call, so this is always an upsert by id:
 * the first call (an exit-save right after Q1, or the final submit if the
 * person never leaves early) creates the row, and a later final submit
 * just updates it — never two rows for one visit.
 *
 * Uses SUPABASE_SERVICE_ROLE_KEY (server-only) rather than the public anon
 * key: feedback_responses holds a real email and freeform text about a
 * specific trial user, and has no RLS policies granting the anon key any
 * access at all. See supabase/migrations/0006_feedback_responses.sql.
 *
 * Env vars:
 *   NEXT_PUBLIC_SUPABASE_URL   — Supabase project URL (same project as the survey)
 *   SUPABASE_SERVICE_ROLE_KEY  — service_role key, server-side only, never NEXT_PUBLIC_
 */

const Q2_OPTIONS = [
  "Sleep plan",
  "Light & caffeine timing",
  "Meal timing",
  "Pre-flight guides",
  "Wellness score",
  "I haven't really used it",
];

const Q8_OPTIONS = ["Continue with VÉLA", "Not sure yet", "I won't continue"];

const TEXT_MAX = 2000;
const USER_AGENT_MAX = 300;
const RATE_LIMIT_WINDOW_SECONDS = 30;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function hashIP(ip: string): string {
  return crypto.createHash("sha256").update(ip).digest("hex");
}

function getClientIP(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const direct = req.headers.get("x-real-ip");
  return forwarded ? forwarded.split(",")[0].trim() : direct || "unknown";
}

function cleanText(value: unknown, maxLen = TEXT_MAX): string | null {
  if (typeof value !== "string") return null;
  // Strip control characters (keep \n \r \t), then cap length.
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
  return cleaned ? cleaned.slice(0, maxLen) : null;
}

function cleanRating(value: unknown, min: number, max: number): number | null {
  if (value === null || value === undefined) return null;
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return null;
  const rounded = Math.round(n);
  return rounded < min || rounded > max ? null : rounded;
}

function cleanEnum(value: unknown, allowed: string[]): string | null {
  return typeof value === "string" && allowed.includes(value) ? value : null;
}

function cleanBoolean(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

function cleanUsed(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  for (const v of value) {
    if (typeof v === "string" && Q2_OPTIONS.includes(v)) seen.add(v);
  }
  return [...seen];
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json({ error: "Feedback service is not configured" }, { status: 503 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    // Honeypot: a real visitor never sees or fills this field (hidden from
    // view and from screen readers via aria-hidden + tabIndex -1). Pretend
    // success so bots don't learn to avoid it next time.
    if (typeof body.hp === "string" && body.hp.trim().length > 0) {
      return NextResponse.json({ success: true }, { status: 201 });
    }

    if (typeof body.id !== "string" || !UUID_RE.test(body.id)) {
      return NextResponse.json({ error: "Missing or invalid id" }, { status: 400 });
    }
    const id = body.id;

    const q1_useful = cleanRating(body.q1_useful, 1, 5);
    if (q1_useful === null) {
      return NextResponse.json({ error: "q1_useful must be a number from 1 to 5" }, { status: 400 });
    }

    const emailRaw = typeof body.email === "string" ? body.email.trim() : "";
    const email = emailRaw && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw) ? emailRaw.toLowerCase() : null;

    const clientIP = getClientIP(req);
    const ip_hash = hashIP(clientIP);

    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    // Basic rate limit: block a burst of DIFFERENT responses from the same
    // IP in a short window. A legitimate exit-save -> final-submit pair for
    // the SAME id is explicitly excluded so it never blocks itself.
    const since = new Date(Date.now() - RATE_LIMIT_WINDOW_SECONDS * 1000).toISOString();
    const { data: recent } = await supabase
      .from("feedback_responses")
      .select("id")
      .eq("ip_hash", ip_hash)
      .neq("id", id)
      .gte("created_at", since)
      .limit(1);
    if (recent && recent.length > 0) {
      return NextResponse.json({ error: "Please wait a moment and try again." }, { status: 429 });
    }

    const row = {
      id,
      email,
      q1_useful,
      q2_used: cleanUsed(body.q2_used),
      q3_roster_fit: cleanRating(body.q3_roster_fit, 1, 5),
      q4_love: cleanText(body.q4_love),
      q5_frustrating: cleanText(body.q5_frustrating),
      q6_wish: cleanText(body.q6_wish),
      q7_recommend: cleanRating(body.q7_recommend, 0, 10),
      q8_after_trial: cleanEnum(body.q8_after_trial, Q8_OPTIONS),
      q8_follow_up: cleanText(body.q8_follow_up),
      q9_contact_ok: cleanBoolean(body.q9_contact_ok),
      q9_chat_ok: cleanBoolean(body.q9_chat_ok) ?? false,
      completed: body.completed === true,
      user_agent: cleanText(req.headers.get("user-agent"), USER_AGENT_MAX),
      ip_hash,
    };

    const { error } = await supabase.from("feedback_responses").upsert(row, { onConflict: "id" });
    if (error) {
      console.error("[feedback] upsert failed:", error.message);
      return NextResponse.json({ error: "Failed to save feedback" }, { status: 500 });
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err) {
    console.error("[feedback] API error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
