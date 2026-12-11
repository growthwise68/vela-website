import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";
import { toCsv } from "@/lib/feedback/csv";

/**
 * GET /api/feedback/export?key=...
 *
 * Secret-protected CSV export of every feedback_responses row, for internal
 * use only (nothing on the site links here). Pass the key either as
 * ?key=... or an `Authorization: Bearer ...` header.
 *
 * Env vars:
 *   FEEDBACK_EXPORT_KEY        — a long random string you choose; required to export
 *   NEXT_PUBLIC_SUPABASE_URL   — same Supabase project the survey/feedback use
 *   SUPABASE_SERVICE_ROLE_KEY  — service_role key, server-side only
 */

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function GET(req: NextRequest) {
  const expectedKey = process.env.FEEDBACK_EXPORT_KEY;
  if (!expectedKey) {
    return NextResponse.json({ error: "Export is not configured" }, { status: 503 });
  }

  const bearerKey = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const providedKey = req.nextUrl.searchParams.get("key") ?? bearerKey;

  if (!providedKey || !safeEqual(providedKey, expectedKey)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Export is not configured" }, { status: 503 });
  }

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  const { data, error } = await supabase
    .from("feedback_responses")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    console.error("[feedback export] query failed:", error.message);
    return NextResponse.json({ error: "Failed to export" }, { status: 500 });
  }

  const csv = toCsv(data ?? []);
  const filename = `feedback-responses-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
