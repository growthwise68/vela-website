import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FullBleed } from "@/components/FullBleed";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  formatUsdCents,
  summarizeCreatorLedger,
  type CreatorLedgerEvent,
} from "@/lib/pay/creator-ledger";
import { PartnerActivityTable } from "@/components/pay/PartnerActivityTable";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Partner Dashboard — VÉLA",
  robots: { index: false, follow: false },
};

type PartnerDashboardProps = {
  params: Promise<{ token: string }>;
};

const EVENT_LABELS: Record<CreatorLedgerEvent["event_type"], string> = {
  TRIAL_STARTED: "Trial started",
  INITIAL_PURCHASE: "New subscriber",
  RENEWAL: "Renewal",
  REFUND: "Refund reversal",
  PAYOUT: "Payout sent",
  ADJUSTMENT: "Adjustment",
};

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default async function PartnerDashboardPage({
  params,
}: PartnerDashboardProps) {
  const { token } = await params;
  const supabase = getSupabaseAdmin();
  if (!supabase || !token?.trim()) {
    console.error("[partner-dashboard] missing admin client or token", {
      hasSupabase: Boolean(supabase),
      hasUrl: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()),
      hasServiceKey: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()),
    });
    notFound();
  }

  const { data: creator, error: creatorError } = await supabase
    .from("creators")
    .select(
      "code, display_name, commission_rate, payout_window_months, refund_buffer_days, min_payout_cents, active"
    )
    .eq("dashboard_token", token.trim())
    .maybeSingle();

  if (creatorError) {
    console.error("[partner-dashboard] creator query failed", {
      code: creatorError.code,
      message: creatorError.message,
    });
    notFound();
  }

  if (!creator) {
    console.error("[partner-dashboard] no creator matched dashboard_token");
    notFound();
  }

  const { data: rawEvents } = await supabase
    .from("creator_ledger_events")
    .select(
      "id, creator_code, event_type, subscriber_id, gross_cents, net_cents, commission_rate, commission_cents, occurred_at, available_at, paid_at, note"
    )
    .eq("creator_code", creator.code)
    .order("occurred_at", { ascending: false });

  const events = (rawEvents ?? []) as CreatorLedgerEvent[];
  const now = new Date();
  const summary = summarizeCreatorLedger(events, {
    now,
    minPayoutCents: Number(creator.min_payout_cents),
  });

  const shareUrl = `https://velaforcrew.com/p/${creator.code.toLowerCase()}`;
  const ratePct = `${Math.round(Number(creator.commission_rate) * 1000) / 10}%`;

  return (
    <div className="w-full">
      <FullBleed className="pt-12 md:pt-16 pb-8">
        <div className="max-w-4xl mx-auto px-6 md:px-8 space-y-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold font-semibold mb-2">
              VÉLA Partner Dashboard
            </p>
            <h1 className="font-display text-3xl md:text-5xl font-light text-ink border-b-2 border-gold pb-3">
              {creator.display_name}
            </h1>
            <p className="mt-3 font-sans text-sm text-inkMid leading-relaxed">
              Your personal link:{" "}
              <strong className="font-mono text-xs text-ink break-all">
                {shareUrl}
              </strong>
            </p>
          </div>

          <div className="rounded-2xl border border-warmLine bg-night px-5 py-4 text-cream flex flex-wrap gap-x-8 gap-y-2 text-xs font-mono uppercase tracking-[0.12em]">
            <span>
              Rate: <strong className="text-goldSoft">{ratePct} of net</strong>
            </span>
            <span>
              Window:{" "}
              <strong className="text-goldSoft">
                {creator.payout_window_months} months
              </strong>
            </span>
            <span>
              Buffer:{" "}
              <strong className="text-goldSoft">
                {creator.refund_buffer_days} days
              </strong>
            </span>
            <span>
              Minimum payout:{" "}
              <strong className="text-goldSoft">
                {formatUsdCents(Number(creator.min_payout_cents))}
              </strong>
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-warmLine bg-parchment/60 p-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-inkFaint">
                Paid Subscribers
              </p>
              <p className="mt-2 font-display text-3xl text-ink">
                {summary.paidSubscribers}
              </p>
              <p className="mt-1 font-sans text-xs text-inkMid">
                {summary.trialStarts} trial{summary.trialStarts === 1 ? "" : "s"} &middot;{" "}
                {summary.renewals} renewal{summary.renewals === 1 ? "" : "s"}
              </p>
            </div>

            <div className="rounded-xl border border-gold/60 bg-parchment p-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-gold">
                Ready to Pay Out
              </p>
              <p className="mt-2 font-display text-3xl text-ink">
                {formatUsdCents(summary.readyForPayoutCents)}
              </p>
              <p className="mt-1 font-sans text-xs text-inkMid">
                {summary.meetsMinimumPayout
                  ? "Eligible for next payout"
                  : `${formatUsdCents(summary.amountToMinimumCents)} to minimum`}
              </p>
            </div>

            <div className="rounded-xl border border-warmLine bg-parchment/60 p-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-inkFaint">
                Pending ({creator.refund_buffer_days}-day buffer)
              </p>
              <p className="mt-2 font-display text-3xl text-ink">
                {formatUsdCents(summary.pendingBufferCents)}
              </p>
              <p className="mt-1 font-sans text-xs text-inkMid">
                {summary.pipelineCommissionCents > 0
                  ? `Est. trial pipeline: ${formatUsdCents(summary.pipelineCommissionCents)}`
                  : "Clears after refund window"}
              </p>
            </div>

            <div className="rounded-xl border border-warmLine bg-parchment/60 p-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-inkFaint">
                Total Paid Out
              </p>
              <p className="mt-2 font-display text-3xl text-ink">
                {formatUsdCents(summary.paidOutCents)}
              </p>
              <p className="mt-1 font-sans text-xs text-inkMid">
                Lifetime earned: {formatUsdCents(summary.lifetimeEarnedCents)}
              </p>
            </div>
          </div>
        </div>
      </FullBleed>

      <FullBleed className="bg-cream pb-16 md:pb-24">
        <div className="max-w-4xl mx-auto px-6 md:px-8">
          <h2 className="font-display text-2xl text-ink mb-4">Pipeline &amp; History</h2>
          <PartnerActivityTable
            events={events}
            shareUrl={shareUrl}
            nowIso={now.toISOString()}
          />
        </div>
      </FullBleed>
    </div>
  );
}
