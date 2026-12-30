import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { normalizeCreatorCode } from "@/lib/pay/creators";
import {
  buildCreatorDashboardUrl,
  buildCreatorSetupUrl,
  buildCreatorShareUrl,
  type CreatorPartnerRecord,
} from "@/lib/pay/creator-partner";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ADMIN_SELECT_FIELDS =
  "code, display_name, email, firebase_uid, commission_rate, payout_window_months, refund_buffer_days, min_payout_cents, active, dashboard_token, invite_token, invite_consumed_at, created_at";

function getAdminSecret(): string {
  return (
    process.env.PARTNER_ADMIN_SECRET?.trim() ||
    process.env.REVENUECAT_PARTNER_WEBHOOK_SECRET?.trim() ||
    ""
  );
}

function authorizeAdmin(request: Request): NextResponse | null {
  const expectedSecret = getAdminSecret();
  if (!expectedSecret) {
    return NextResponse.json(
      { error: "admin_secret_not_configured" },
      { status: 503 }
    );
  }
  const authHeader = request.headers.get("authorization")?.trim() ?? "";
  if (authHeader !== `Bearer ${expectedSecret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return null;
}

function formatAdminCreator(row: CreatorPartnerRecord) {
  return {
    ...row,
    commission_rate: Number(row.commission_rate),
    payout_window_months: Number(row.payout_window_months),
    refund_buffer_days: Number(row.refund_buffer_days),
    min_payout_cents: Number(row.min_payout_cents),
    share_url: buildCreatorShareUrl(row.code),
    dashboard_url: buildCreatorDashboardUrl(row.dashboard_token),
    setup_url: row.invite_token ? buildCreatorSetupUrl(row.invite_token) : null,
  };
}

function generateToken(): string {
  return crypto.randomBytes(24).toString("base64url");
}

export async function GET(request: Request) {
  const authErr = authorizeAdmin(request);
  if (authErr) return authErr;

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "supabase_admin_not_configured" },
      { status: 503 }
    );
  }

  const { data, error } = await supabase
    .from("creators")
    .select(ADMIN_SELECT_FIELDS)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[partners/admin] list failed:", error);
    return NextResponse.json(
      { error: "creator_list_failed" },
      { status: 500 }
    );
  }

  const creators = ((data ?? []) as CreatorPartnerRecord[]).map(
    formatAdminCreator
  );
  return NextResponse.json({ creators });
}

export async function POST(request: Request) {
  const authErr = authorizeAdmin(request);
  if (authErr) return authErr;

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "supabase_admin_not_configured" },
      { status: 503 }
    );
  }

  let body: {
    display_name?: unknown;
    code?: unknown;
    commission_percent?: unknown;
    payout_window_months?: unknown;
    email?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const displayName =
    typeof body.display_name === "string" ? body.display_name.trim() : "";
  const code = normalizeCreatorCode(body.code);
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const commissionPercent = Number(body.commission_percent);
  const payoutWindowMonths =
    body.payout_window_months === undefined || body.payout_window_months === ""
      ? 12
      : Number(body.payout_window_months);

  if (!displayName) {
    return NextResponse.json(
      { error: "display_name_required" },
      { status: 400 }
    );
  }
  if (!code) {
    return NextResponse.json({ error: "invalid_code" }, { status: 400 });
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  }
  if (
    !Number.isFinite(commissionPercent) ||
    commissionPercent <= 0 ||
    commissionPercent > 100
  ) {
    return NextResponse.json(
      { error: "invalid_commission_percent" },
      { status: 400 }
    );
  }
  if (
    !Number.isInteger(payoutWindowMonths) ||
    payoutWindowMonths <= 0
  ) {
    return NextResponse.json(
      { error: "invalid_payout_window_months" },
      { status: 400 }
    );
  }

  const commissionRate = Math.round(commissionPercent * 100) / 10000;
  const dashboardToken = generateToken();
  const inviteToken = generateToken();

  const { data: created, error } = await supabase
    .from("creators")
    .insert({
      code,
      display_name: displayName,
      email,
      commission_rate: commissionRate,
      payout_window_months: payoutWindowMonths,
      dashboard_token: dashboardToken,
      invite_token: inviteToken,
      active: false,
    })
    .select(ADMIN_SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "duplicate_code_or_email" },
        { status: 409 }
      );
    }
    console.error("[partners/admin] create failed:", error);
    return NextResponse.json(
      { error: "creator_create_failed" },
      { status: 500 }
    );
  }

  const formatted = formatAdminCreator(created as CreatorPartnerRecord);
  return NextResponse.json(
    {
      creator: formatted,
      setup_url: formatted.setup_url,
      dashboard_url: formatted.dashboard_url,
    },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const authErr = authorizeAdmin(request);
  if (authErr) return authErr;

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "supabase_admin_not_configured" },
      { status: 503 }
    );
  }

  let body: {
    code?: unknown;
    active?: unknown;
    regenerate_invite?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const code = normalizeCreatorCode(body.code);
  if (!code) {
    return NextResponse.json({ error: "invalid_code" }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.active === "boolean") {
    updates.active = body.active;
  }
  if (body.regenerate_invite === true) {
    updates.invite_token = generateToken();
    updates.invite_consumed_at = null;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "no_updates_provided" }, { status: 400 });
  }

  const { data: updated, error } = await supabase
    .from("creators")
    .update(updates)
    .eq("code", code)
    .select(ADMIN_SELECT_FIELDS)
    .maybeSingle();

  if (error) {
    console.error("[partners/admin] update failed:", error);
    return NextResponse.json(
      { error: "creator_update_failed" },
      { status: 500 }
    );
  }
  if (!updated) {
    return NextResponse.json({ error: "creator_not_found" }, { status: 404 });
  }

  const formatted = formatAdminCreator(updated as CreatorPartnerRecord);
  return NextResponse.json({
    creator: formatted,
    setup_url: formatted.setup_url,
  });
}
