import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  extractBearerToken,
  verifyFirebaseIdToken,
} from "@/lib/firebase-server-auth";
import { toCreatorHubProfile } from "@/lib/pay/creator-partner";

export async function POST(request: Request) {
  const idToken = extractBearerToken(request);
  if (!idToken) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let identity;
  try {
    identity = await verifyFirebaseIdToken(idToken);
  } catch (err) {
    if (err instanceof Error && err.message === "firebase_auth_unconfigured") {
      return NextResponse.json(
        { error: "auth_unconfigured" },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: "invalid_token" }, { status: 401 });
  }

  if (!identity) {
    return NextResponse.json({ error: "invalid_token" }, { status: 401 });
  }

  let body: { token?: unknown };
  try {
    body = (await request.json()) as { token?: unknown };
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const inviteToken = typeof body?.token === "string" ? body.token.trim() : "";
  if (!inviteToken) {
    return NextResponse.json({ error: "missing_token" }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "supabase_admin_not_configured" },
      { status: 503 }
    );
  }

  const { data: existing, error: lookupError } = await supabase
    .from("creators")
    .select(
      "code, display_name, email, commission_rate, payout_window_months, dashboard_token, invite_token"
    )
    .eq("invite_token", inviteToken)
    .maybeSingle();

  if (lookupError) {
    console.error("[partners/setup] lookup failed:", lookupError);
    return NextResponse.json(
      { error: "creator_lookup_failed" },
      { status: 500 }
    );
  }

  if (!existing) {
    return NextResponse.json(
      { error: "invite_not_found_or_used" },
      { status: 404 }
    );
  }

  const updatedEmail = existing.email || identity.email || null;
  const nowIso = new Date().toISOString();

  const { data: updated, error: updateError } = await supabase
    .from("creators")
    .update({
      firebase_uid: identity.uid,
      email: updatedEmail,
      active: true,
      invite_token: null,
      invite_consumed_at: nowIso,
    })
    .eq("code", existing.code)
    .eq("invite_token", inviteToken)
    .select(
      "code, display_name, commission_rate, payout_window_months, dashboard_token"
    )
    .maybeSingle();

  if (updateError) {
    if (updateError.code === "23505") {
      return NextResponse.json(
        { error: "account_already_linked" },
        { status: 409 }
      );
    }
    console.error("[partners/setup] update failed:", updateError);
    return NextResponse.json(
      { error: "creator_activation_failed" },
      { status: 500 }
    );
  }

  if (!updated) {
    return NextResponse.json(
      { error: "invite_not_found_or_used" },
      { status: 404 }
    );
  }

  return NextResponse.json({ creator: toCreatorHubProfile(updated) });
}
