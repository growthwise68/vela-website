"use client";

import { useMemo, useState } from "react";
import {
  estimatePlanNetCents,
  estimateTrialCommissionCents,
  formatAnonymizedSubscriberId,
  formatUsdCents,
  getLedgerEventStatus,
  type CreatorLedgerEvent,
} from "@/lib/pay/creator-ledger";

type FilterTab = "all" | "Trial" | "Pending" | "Ready" | "Paid";
type SortOption = "newest" | "oldest" | "highest" | "subscriber";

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

type PartnerActivityTableProps = {
  events: CreatorLedgerEvent[];
  shareUrl: string;
  nowIso: string;
};

export function PartnerActivityTable({
  events,
  shareUrl,
  nowIso,
}: PartnerActivityTableProps) {
  const [filter, setFilter] = useState<FilterTab>("all");
  const [sort, setSort] = useState<SortOption>("newest");
  const [search, setSearch] = useState("");

  const now = useMemo(() => new Date(nowIso), [nowIso]);

  const enriched = useMemo(
    () =>
      events.map((event) => {
        const status = getLedgerEventStatus(event, now);
        const subscriberLabel =
          event.event_type === "PAYOUT"
            ? "—"
            : formatAnonymizedSubscriberId(event.subscriber_id);
        const estNetCents =
          event.event_type === "TRIAL_STARTED"
            ? estimatePlanNetCents(event.note)
            : null;
        const estCommissionCents =
          event.event_type === "TRIAL_STARTED"
            ? estimateTrialCommissionCents(
                event.note,
                Number(event.commission_rate)
              )
            : null;
        const sortCommissionCents =
          event.event_type === "TRIAL_STARTED"
            ? estCommissionCents ?? 0
            : event.commission_cents;

        return {
          event,
          status,
          subscriberLabel,
          estNetCents,
          estCommissionCents,
          sortCommissionCents,
        };
      }),
    [events, now]
  );

  const counts = useMemo(() => {
    const c: Record<FilterTab, number> = {
      all: enriched.length,
      Trial: 0,
      Pending: 0,
      Ready: 0,
      Paid: 0,
    };
    for (const row of enriched) {
      c[row.status] += 1;
    }
    return c;
  }, [enriched]);

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = enriched.filter((row) => {
      if (filter !== "all" && row.status !== filter) return false;
      if (!q) return true;
      return (
        row.subscriberLabel.toLowerCase().includes(q) ||
        (row.event.note ?? "").toLowerCase().includes(q) ||
        (EVENT_LABELS[row.event.event_type] ?? row.event.event_type)
          .toLowerCase()
          .includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sort === "oldest") {
        return (
          new Date(a.event.occurred_at).getTime() -
          new Date(b.event.occurred_at).getTime()
        );
      }
      if (sort === "highest") {
        return b.sortCommissionCents - a.sortCommissionCents;
      }
      if (sort === "subscriber") {
        return a.subscriberLabel.localeCompare(b.subscriberLabel);
      }
      return (
        new Date(b.event.occurred_at).getTime() -
        new Date(a.event.occurred_at).getTime()
      );
    });
  }, [enriched, filter, search, sort]);

  if (events.length === 0) {
    return (
      <div className="rounded-xl border border-warmLine bg-parchment/40 p-6 font-sans text-sm text-inkMid">
        No paid conversions yet. Share{" "}
        <strong className="font-mono text-xs text-ink">{shareUrl}</strong> —
        every verified trial, payment, renewal, and payout will appear here
        automatically.
      </div>
    );
  }

  const tabs: { id: FilterTab; label: string }[] = [
    { id: "all", label: "All" },
    { id: "Trial", label: "Trials" },
    { id: "Pending", label: "Pending" },
    { id: "Ready", label: "Ready" },
    { id: "Paid", label: "Paid History" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter activity">
          {tabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors ${
                  active
                    ? "border-gold bg-gold text-ink font-semibold"
                    : "border-warmLine bg-parchment/60 text-inkMid hover:border-gold/60 hover:text-ink"
                }`}
              >
                {tab.label}
                <span className="opacity-75">{counts[tab.id]}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Crew # or plan…"
            className="rounded-lg border border-warmLine bg-parchment/60 px-3 py-1.5 font-sans text-xs text-ink placeholder:text-inkFaint focus:border-gold focus:outline-none"
          />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            aria-label="Sort activity"
            className="rounded-lg border border-warmLine bg-parchment/60 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-ink focus:border-gold focus:outline-none"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="highest">Highest commission</option>
            <option value="subscriber">Subscriber ID</option>
          </select>
        </div>
      </div>

      {visibleRows.length === 0 ? (
        <div className="rounded-xl border border-warmLine bg-parchment/40 p-6 font-sans text-sm text-inkMid">
          No matching entries for this filter.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-warmLine bg-parchment/40">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-warmLine font-mono text-[11px] uppercase tracking-[0.12em] text-inkFaint">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Subscriber</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4 text-right">Net Revenue</th>
                <th className="py-3 px-4 text-right">Commission</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="font-sans text-sm text-ink divide-y divide-warmLine/60">
              {visibleRows.map(
                ({
                  event,
                  status,
                  subscriberLabel,
                  estNetCents,
                  estCommissionCents,
                }) => (
                  <tr key={event.id}>
                    <td className="py-3 px-4 whitespace-nowrap text-inkMid">
                      {formatDate(event.occurred_at)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-mono text-xs text-inkMid">
                      {subscriberLabel}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div>
                        {EVENT_LABELS[event.event_type] ?? event.event_type}
                      </div>
                      {event.note ? (
                        <div className="font-mono text-[11px] text-inkFaint">
                          {event.note}
                        </div>
                      ) : null}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap text-inkMid">
                      {event.event_type === "PAYOUT"
                        ? "—"
                        : event.event_type === "TRIAL_STARTED"
                          ? estNetCents !== null
                            ? `Est. ${formatUsdCents(estNetCents)}`
                            : "—"
                          : formatUsdCents(event.net_cents)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap font-medium">
                      {event.event_type === "TRIAL_STARTED" ? (
                        estCommissionCents !== null ? (
                          <span className="font-normal text-inkMid">
                            Est. {formatUsdCents(estCommissionCents)}
                          </span>
                        ) : (
                          "—"
                        )
                      ) : (
                        formatUsdCents(event.commission_cents)
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.08em]">
                      <span
                        className={
                          status === "Paid"
                            ? "text-inkFaint"
                            : status === "Ready"
                              ? "text-gold font-semibold"
                              : "text-inkMid"
                        }
                      >
                        {status}
                      </span>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
