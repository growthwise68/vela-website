import { PRICES_USD_CENTS } from "@/lib/pricing";

export const DEFAULT_WEB_TAKEHOME = 0.953; // After 4.7% Stripe + card fees

export type CreatorLedgerEventType =
  | "TRIAL_STARTED"
  | "INITIAL_PURCHASE"
  | "RENEWAL"
  | "REFUND"
  | "PAYOUT"
  | "ADJUSTMENT";

export type CreatorLedgerEvent = {
  id: string;
  creator_code: string;
  rc_event_id?: string | null;
  event_type: CreatorLedgerEventType;
  subscriber_id?: string | null;
  gross_cents: number;
  net_cents: number;
  commission_rate: number;
  commission_cents: number;
  occurred_at: string;
  available_at: string;
  paid_at?: string | null;
  note?: string | null;
};

export type CreatorLedgerSummary = {
  trialStarts: number;
  paidSubscribers: number;
  renewals: number;
  refunds: number;
  lifetimeEarnedCents: number;
  pendingBufferCents: number;
  pipelineCommissionCents: number;
  readyForPayoutCents: number;
  paidOutCents: number;
  meetsMinimumPayout: boolean;
  amountToMinimumCents: number;
};

export function calculateCommissionCents(
  netCents: number,
  commissionRate: number
): number {
  if (!Number.isFinite(netCents) || !Number.isFinite(commissionRate)) {
    return 0;
  }
  return Math.round(netCents * commissionRate);
}

export function isWithinPayoutWindow(
  firstPurchaseAt: Date,
  eventAt: Date,
  windowMonths: number
): boolean {
  if (
    !Number.isFinite(firstPurchaseAt.getTime()) ||
    !Number.isFinite(eventAt.getTime()) ||
    !Number.isFinite(windowMonths) ||
    windowMonths <= 0
  ) {
    return false;
  }
  const cutoff = new Date(firstPurchaseAt.getTime());
  cutoff.setUTCMonth(cutoff.getUTCMonth() + windowMonths);
  return eventAt.getTime() <= cutoff.getTime();
}

export function formatAnonymizedSubscriberId(
  subscriberId?: string | null
): string {
  const trimmed = subscriberId?.trim();
  if (!trimmed) return "—";
  // Deterministic 32-bit FNV-1a hash so creators see a stable label per person
  // without exposing real UIDs, emails, or names.
  let hash = 0x811c9dc5;
  for (let i = 0; i < trimmed.length; i++) {
    hash ^= trimmed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const hex = (hash >>> 0).toString(16).padStart(8, "0").slice(0, 6);
  return `Crew #${hex}`;
}

export function getLedgerEventStatus(
  event: Pick<CreatorLedgerEvent, "event_type" | "available_at" | "paid_at">,
  now: Date = new Date()
): "Trial" | "Paid" | "Ready" | "Pending" {
  if (event.event_type === "TRIAL_STARTED") {
    return "Trial";
  }
  if (event.event_type === "PAYOUT" || Boolean(event.paid_at)) {
    return "Paid";
  }
  const availableTime = new Date(event.available_at).getTime();
  if (Number.isFinite(availableTime) && availableTime <= now.getTime()) {
    return "Ready";
  }
  return "Pending";
}

export function estimatePlanGrossCents(
  planOrProductId?: string | null
): number | null {
  const lower = planOrProductId?.trim().toLowerCase() ?? "";
  if (!lower) return null;
  if (lower.includes("founding")) return PRICES_USD_CENTS.foundingAnnual;
  if (lower.includes("annual") || lower.includes("year")) {
    return PRICES_USD_CENTS.annual;
  }
  if (lower.includes("month")) return PRICES_USD_CENTS.monthly;
  return null;
}

export function estimatePlanNetCents(
  planOrProductId?: string | null
): number | null {
  const gross = estimatePlanGrossCents(planOrProductId);
  if (gross === null) return null;
  return Math.round(gross * DEFAULT_WEB_TAKEHOME);
}

export function estimateTrialCommissionCents(
  planOrProductId: string | null | undefined,
  commissionRate: number
): number | null {
  const net = estimatePlanNetCents(planOrProductId);
  if (net === null) return null;
  return calculateCommissionCents(net, commissionRate);
}

export function summarizeCreatorLedger(
  events: readonly CreatorLedgerEvent[],
  options: { now?: Date; minPayoutCents?: number } = {}
): CreatorLedgerSummary {
  const now = options.now ?? new Date();
  const minPayoutCents = options.minPayoutCents ?? 5000;

  // Track subscribers who have already converted so active trials aren't double-counted.
  const convertedSubscribers = new Set<string>();
  for (const event of events) {
    if (event.event_type === "INITIAL_PURCHASE" && event.subscriber_id?.trim()) {
      convertedSubscribers.add(event.subscriber_id.trim());
    }
  }

  let trialStarts = 0;
  let paidSubscribers = 0;
  let renewals = 0;
  let refunds = 0;
  let lifetimeEarnedCents = 0;
  let pendingBufferCents = 0;
  let pipelineCommissionCents = 0;
  let readyForPayoutCents = 0;
  let paidOutCents = 0;

  for (const event of events) {
    if (event.event_type === "TRIAL_STARTED") {
      trialStarts += 1;
      const subId = event.subscriber_id?.trim();
      if (!subId || !convertedSubscribers.has(subId)) {
        const est = estimateTrialCommissionCents(
          event.note,
          Number(event.commission_rate)
        );
        if (est !== null) pipelineCommissionCents += est;
      }
      continue;
    }
    if (event.event_type === "PAYOUT") {
      paidOutCents += Math.abs(event.commission_cents);
      continue;
    }

    if (event.event_type === "INITIAL_PURCHASE") paidSubscribers += 1;
    if (event.event_type === "RENEWAL") renewals += 1;
    if (event.event_type === "REFUND") refunds += 1;

    lifetimeEarnedCents += event.commission_cents;

    if (event.paid_at) {
      continue;
    }

    const status = getLedgerEventStatus(event, now);
    if (status === "Ready") {
      readyForPayoutCents += event.commission_cents;
    } else {
      pendingBufferCents += event.commission_cents;
    }
  }

  // Never display negative ready balance due to a refund exceeding cleared earnings
  const meetsMinimumPayout = readyForPayoutCents >= minPayoutCents;
  const amountToMinimumCents = Math.max(0, minPayoutCents - readyForPayoutCents);

  return {
    trialStarts,
    paidSubscribers,
    renewals,
    refunds,
    lifetimeEarnedCents,
    pendingBufferCents,
    pipelineCommissionCents,
    readyForPayoutCents,
    paidOutCents,
    meetsMinimumPayout,
    amountToMinimumCents,
  };
}

export function formatPlanLabel(productId?: string | null): string | null {
  const trimmed = productId?.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower.includes("founding")) return "Founding Annual";
  if (lower.includes("annual") || lower.includes("year")) return "Core Annual";
  if (lower.includes("month")) return "Core Monthly";
  return trimmed
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function formatUsdCents(cents: number): string {
  const negative = cents < 0;
  const abs = Math.abs(cents) / 100;
  const formatted = abs.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return negative ? `-${formatted}` : formatted;
}
