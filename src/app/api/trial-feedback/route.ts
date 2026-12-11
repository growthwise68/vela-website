import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

/**
 * POST /api/trial-feedback
 *
 * One insert per completed /trial-feedback survey — fired once, either when
 * "Yes, it's packed" (stored as "continue") is tapped on the intent
 * question, or from the "What would make VÉLA worth keeping?" follow-up
 * (Finish or Skip, both submit).
 * Two submissions from the same email are two rows (no dedup/upsert), by
 * spec. Uses the same Supabase project (and the public anon key, same as
 * /api/survey) as the rest of the site; trial_feedback has no select grant
 * for anon, so the table can never be read back through that key.
 *
 * Env vars: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
 */

const PLATFORM_OPTIONS = ["ios", "android"];
const PLAN_OPTIONS = ["monthly", "annual", "founding"];
const FLYING_OPTIONS = ["none", "1-2", "3+"];
const MOST_USED_OPTIONS = [
  "Rest Plan (sleep, meals, caffeine)",
  "Duty Prep",
  "Insights (body clock vs local time)",
  "Wellness score",
  "Adding my roster",
  "I haven't really used it",
];
const INTENT_OPTIONS = ["continue", "unsure", "wont_continue"];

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

    const frustrationsOrMissing = cleanText(body.frustrations_or_missing, "frustrations_or_missing");
    if (!frustrationsOrMissing.ok) return NextResponse.json({ error: frustrationsOrMissing.error }, { status: 400 });
    const changeMind = cleanText(body.change_mind, "change_mind");
    if (!changeMind.ok) return NextResponse.json({ error: changeMind.error }, { status: 400 });

    const row = {
      email,
      platform: cleanEnum(body.platform, PLATFORM_OPTIONS),
      plan: cleanEnum(body.plan, PLAN_OPTIONS),
      flying: cleanEnum(body.flying, FLYING_OPTIONS),
      usefulness: cleanRating(body.usefulness, 1, 5),
      most_used: cleanEnum(body.most_used, MOST_USED_OPTIONS),
      roster_fit: cleanRating(body.roster_fit, 1, 5),
      frustrations_or_missing: frustrationsOrMissing.value,
      nps: cleanRating(body.nps, 0, 10),
      intent: cleanEnum(body.intent, INTENT_OPTIONS),
      change_mind: changeMind.value,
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
