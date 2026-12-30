import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  findActiveCreatorAndLinkUid,
  toCreatorStatusPayload,
} from "@/lib/pay/creator-partner";

export async function POST(request: Request) {
  const expectedSecret = process.env.REVENUECAT_PARTNER_WEBHOOK_SECRET?.trim();
  if (!expectedSecret) {
    return NextResponse.json(
      { error: "webhook_secret_not_configured" },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get("authorization")?.trim() ?? "";
  if (authHeader !== `Bearer ${expectedSecret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: { uid?: unknown; email?: unknown };
  try {
    body = (await request.json()) as { uid?: unknown; email?: unknown };
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const uid = typeof body?.uid === "string" ? body.uid.trim() : "";
  const email =
    typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

  if (!uid && !email) {
    return NextResponse.json(
      { error: "missing_uid_or_email" },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "supabase_admin_not_configured" },
      { status: 503 }
    );
  }

  try {
    const creator = await findActiveCreatorAndLinkUid(supabase, { uid, email });
    if (!creator) {
      return NextResponse.json({ creator: null });
    }
    return NextResponse.json({ creator: toCreatorStatusPayload(creator) });
  } catch (err) {
    console.error("[creator-status] lookup failed:", err);
    return NextResponse.json(
      { error: "creator_lookup_failed" },
      { status: 500 }
    );
  }
}
