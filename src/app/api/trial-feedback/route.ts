import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

/**
 * POST /api/trial-feedback
 *
 * One insert per completed /trial-feedback survey — fired once, at Q9.
 * Two submissions from the same email are two rows (no dedup/upsert), by
 * spec. Uses the same Supabase project (and the public anon key, same as
 * /api/survey) as the rest of the site; trial_feedback has no select grant
 * for anon, so the table can never be read back through that key.
 *
 * Env vars: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
 */

const PLATFORM_OPTIONS = ["ios", "android"];
const PLAN_OPTIONS = ["monthly", "annual", "founding"];
const FLYING_OPTIONS = ["None", "1–2 trips", "3 or more"];
const FEATURES_OPTIONS = [
  "Rest Plan (sleep, meals, caffeine)",
  "Duty Prep",
  "Insights (body clock vs local time)",
  "Wellness score",
  "Adding my roster",
  "I haven't really used it",
];
const INTENT_OPTIONS = ["Continue with VÉLA", "Not sure yet", "Won't continue"];

const TEXT_MAX = 2000;

function cleanEnum(value: unknown, allowed: string[]): string | null {
  return typeof value === "string" && allowed.includes(value) ? value : null;
}

function cleanRating(value: unknown, min: number, max: number): number | null {
  if (value === null || value === undefined) return null;
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return null;
  const rounded = Math.round(n);
  return rounded < min || rounded > max ? null : rounded;
}

function cleanBoolean(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

function cleanFeatures(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  for (const v of value) {
    if (typeof v === "string" && FEATURES_OPTIONS.includes(v)) seen.add(v);
  }
  return [...seen];
}

/** Returns the trimmed string, or a rejection reason if it's too long. */
function cleanText(value: unknown, field: string): { ok: true; value: string | null } | { ok: false; error: string } {
  if (value === null || value === undefined || value === "") return { ok: true, value: null };
  if (typeof value !== "string") return { ok: false, error: `${field} must be a string` };
  if (value.length > TEXT_MAX) {
    return { ok: false, error: `${field} must be ${TEXT_MAX} characters or fewer` };
  }
  const trimmed = value.trim();
  return { ok: true, value: trimmed || null };
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json({ error: "Feedback service is not configured" }, { status: 503 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const emailRaw = typeof body.email === "string" ? body.email.trim() : "";
    const email = emailRaw && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw) ? emailRaw.toLowerCase() : null;

    const loveOrWish = cleanText(body.love_or_wish, "love_or_wish");
    if (!loveOrWish.ok) return NextResponse.json({ error: loveOrWish.error }, { status: 400 });
    const frustrations = cleanText(body.frustrations, "frustrations");
    if (!frustrations.ok) return NextResponse.json({ error: frustrations.error }, { status: 400 });
    const changeMind = cleanText(body.change_mind, "change_mind");
    if (!changeMind.ok) return NextResponse.json({ error: changeMind.error }, { status: 400 });

    const row = {
      email,
      platform: cleanEnum(body.platform, PLATFORM_OPTIONS),
      plan: cleanEnum(body.plan, PLAN_OPTIONS),
      flying: cleanEnum(body.flying, FLYING_OPTIONS),
      usefulness: cleanRating(body.usefulness, 1, 5),
      features_used: cleanFeatures(body.features_used),
      roster_fit: cleanRating(body.roster_fit, 1, 5),
      love_or_wish: loveOrWish.value,
      frustrations: frustrations.value,
      nps: cleanRating(body.nps, 0, 10),
      intent: cleanEnum(body.intent, INTENT_OPTIONS),
      change_mind: changeMind.value,
      can_contact: cleanBoolean(body.can_contact),
      wants_chat: cleanBoolean(body.wants_chat) ?? false,
    };

    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
    const { error } = await supabase.from("trial_feedback").insert([row]);
    if (error) {
      console.error("[trial-feedback] insert failed:", error.message);
      return NextResponse.json({ error: "Failed to save feedback" }, { status: 500 });
    }

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (err) {
    console.error("[trial-feedback] API error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
