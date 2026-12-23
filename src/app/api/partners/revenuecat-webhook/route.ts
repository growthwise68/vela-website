import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { normalizeCreatorCode } from "@/lib/pay/creators";
import {
  DEFAULT_WEB_TAKEHOME,
  calculateCommissionCents,
  formatPlanLabel,
  isWithinPayoutWindow,
  type CreatorLedgerEventType,
} from "@/lib/pay/creator-ledger";

type RcEvent = {
  id?: string;
  type?: string;
  product_id?: string;
  app_user_id?: string;
  original_app_user_id?: string;
  price?: number;
  price_in_purchased_currency?: number;
  period_type?: string;
  takehome_percentage?: number;
  purchased_at_ms?: number;
  event_timestamp_ms?: number;
  subscriber_attributes?: Record<string, { value?: string } | undefined>;
};

function extractCreatorCode(event: RcEvent): string | null {
  const attrs = event.subscriber_attributes ?? {};
  const raw =
    attrs.$utmContent?.value ??
    attrs.utm_content?.value ??
    attrs.$utm_content?.value ??
    null;
  return normalizeCreatorCode(raw);
}

function mapEventType(event: RcEvent): CreatorLedgerEventType | null {
  const type = (event.type ?? "").toUpperCase();
  const price = typeof event.price === "number" ? event.price : 0;
  const periodType = (event.period_type ?? "").toUpperCase();

  if (type === "INITIAL_PURCHASE" && (price === 0 || periodType === "TRIAL")) {
    return "TRIAL_STARTED";
  }
  if (type === "INITIAL_PURCHASE" && price > 0) return "INITIAL_PURCHASE";
  if (type === "RENEWAL" && price > 0) return "RENEWAL";
  if (type === "REFUND") return "REFUND";
  if (type === "CANCELLATION" && price < 0) return "REFUND";
  if (type === "CANCELLATION" && (price === 0 || periodType === "TRIAL")) {
    return "TRIAL_CANCELED";
  }
  return null;
}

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

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "supabase_admin_not_configured" },
      { status: 503 }
    );
  }

  let body: { event?: RcEvent };
  try {
    body = (await request.json()) as { event?: RcEvent };
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const event = body?.event;
  if (!event || !event.id) {
    return NextResponse.json({ ok: true, ignored: "missing_event" });
  }

  const mappedType = mapEventType(event);
  if (!mappedType) {
    return NextResponse.json({ ok: true, ignored: "non_commissionable_event" });
  }

  const creatorCode = extractCreatorCode(event);
  if (!creatorCode) {
    return NextResponse.json({ ok: true, ignored: "no_creator_code" });
  }

  const { data: creator, error: creatorErr } = await supabase
    .from("creators")
    .select(
      "code, commission_rate, payout_window_months, refund_buffer_days, active"
    )
    .eq("code", creatorCode)
    .eq("active", true)
    .maybeSingle();

  if (creatorErr) {
    return NextResponse.json({ error: "creator_lookup_failed" }, { status: 500 });
  }
  if (!creator) {
    return NextResponse.json({ ok: true, ignored: "unknown_or_inactive_creator" });
  }

  const subscriberId = event.original_app_user_id || event.app_user_id || null;
  const occurredMs =
    event.purchased_at_ms ?? event.event_timestamp_ms ?? Date.now();
  const occurredAt = new Date(occurredMs);

  // Enforce the creator's payout window on renewals.
  if (mappedType === "RENEWAL" && subscriberId) {
    const { data: firstPurchase } = await supabase
      .from("creator_ledger_events")
      .select("occurred_at")
      .eq("creator_code", creator.code)
      .eq("subscriber_id", subscriberId)
      .eq("event_type", "INITIAL_PURCHASE")
      .order("occurred_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (
      firstPurchase?.occurred_at &&
      !isWithinPayoutWindow(
        new Date(firstPurchase.occurred_at),
        occurredAt,
        creator.payout_window_months
      )
    ) {
      return NextResponse.json({ ok: true, ignored: "outside_payout_window" });
    }
  }

  const rawPrice = typeof event.price === "number" ? event.price : 0;
  const isTrial =
    mappedType === "TRIAL_STARTED" || mappedType === "TRIAL_CANCELED";
  const signedPrice = isTrial
    ? 0
    : mappedType === "REFUND"
      ? -Math.abs(rawPrice)
      : Math.abs(rawPrice);
  const takehome =
    typeof event.takehome_percentage === "number" &&
    event.takehome_percentage > 0 &&
    event.takehome_percentage <= 1
      ? event.takehome_percentage
      : DEFAULT_WEB_TAKEHOME;

  const grossCents = Math.round(signedPrice * 100);
  const netCents = Math.round(grossCents * takehome);
  const commissionRate = Number(creator.commission_rate);
  const commissionCents = isTrial
    ? 0
    : calculateCommissionCents(netCents, commissionRate);

  const availableAt = new Date(occurredAt.getTime());
  if (mappedType !== "REFUND" && !isTrial) {
    availableAt.setUTCDate(
      availableAt.getUTCDate() + Number(creator.refund_buffer_days)
    );
  }

  const { error: insertErr } = await supabase
    .from("creator_ledger_events")
    .insert({
      creator_code: creator.code,
      rc_event_id: event.id,
      event_type: mappedType,
      subscriber_id: subscriberId,
      gross_cents: grossCents,
      net_cents: netCents,
      commission_rate: commissionRate,
      commission_cents: commissionCents,
      occurred_at: occurredAt.toISOString(),
      available_at: availableAt.toISOString(),
      note: formatPlanLabel(event.product_id),
    });

  if (insertErr) {
    // Idempotent duplicate delivery from RevenueCat.
    if (insertErr.code === "23505") {
      return NextResponse.json({ ok: true, duplicate: true });
    }
    return NextResponse.json({ error: "ledger_insert_failed" }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    creator_code: creator.code,
    event_type: mappedType,
    commission_cents: commissionCents,
  });
}
