import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  extractBearerToken,
  verifyFirebaseIdToken,
} from "@/lib/firebase-server-auth";
import {
  findActiveCreatorAndLinkUid,
  toCreatorHubProfile,
} from "@/lib/pay/creator-partner";

export async function GET(request: Request) {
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

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "supabase_admin_not_configured" },
      { status: 503 }
    );
  }

  try {
    const creator = await findActiveCreatorAndLinkUid(supabase, {
      uid: identity.uid,
      email: identity.emailVerified ? identity.email : null,
    });
    if (!creator) {
      return NextResponse.json({ creator: null });
    }
    return NextResponse.json({ creator: toCreatorHubProfile(creator) });
  } catch (err) {
    console.error("[partners/me] lookup failed:", err);
    return NextResponse.json(
      { error: "creator_lookup_failed" },
      { status: 500 }
    );
  }
}
