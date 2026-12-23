import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateCommissionCents,
  formatAnonymizedSubscriberId,
  formatPlanLabel,
  formatUsdCents,
  getLedgerEventStatus,
  isWithinPayoutWindow,
  summarizeCreatorLedger,
  type CreatorLedgerEvent,
} from "./creator-ledger";

describe("creator commission ledger math", () => {
  it("applies each creator's negotiated rate to net revenue and reversals", () => {
    assert.equal(calculateCommissionCents(9700, 0.2), 1940);
    assert.equal(calculateCommissionCents(9700, 0.25), 2425);
    assert.equal(calculateCommissionCents(9700, 0.3), 2910);
    assert.equal(calculateCommissionCents(-9700, 0.25), -2425);
  });

  it("enforces the 12-month payout window cutoff", () => {
    const start = new Date("2026-01-15T00:00:00Z");
    const month11 = new Date("2026-12-15T00:00:00Z");
    const exact12 = new Date("2027-01-15T00:00:00Z");
    const month13 = new Date("2027-02-15T00:00:00Z");

    assert.equal(isWithinPayoutWindow(start, month11, 12), true);
    assert.equal(isWithinPayoutWindow(start, exact12, 12), true);
    assert.equal(isWithinPayoutWindow(start, month13, 12), false);
  });

  it("splits pending 30-day buffer vs ready balance and tracks $50 minimum", () => {
    const now = new Date("2026-06-15T00:00:00Z");
    const events: CreatorLedgerEvent[] = [
      {
        id: "1",
        creator_code: "ALEX",
        event_type: "INITIAL_PURCHASE",
        gross_cents: 9999,
        net_cents: 9700,
        commission_rate: 0.25,
        commission_cents: 2425,
        occurred_at: "2026-04-01T00:00:00Z",
        available_at: "2026-05-01T00:00:00Z", // ready
        paid_at: null,
      },
      {
        id: "2",
        creator_code: "ALEX",
        event_type: "RENEWAL",
        gross_cents: 9999,
        net_cents: 9700,
        commission_rate: 0.25,
        commission_cents: 2425,
        occurred_at: "2026-04-10T00:00:00Z",
        available_at: "2026-05-10T00:00:00Z", // ready
        paid_at: null,
      },
      {
        id: "3",
        creator_code: "ALEX",
        event_type: "INITIAL_PURCHASE",
        gross_cents: 9999,
        net_cents: 9700,
        commission_rate: 0.25,
        commission_cents: 2425,
        occurred_at: "2026-06-01T00:00:00Z",
        available_at: "2026-07-01T00:00:00Z", // pending buffer
        paid_at: null,
      },
      {
        id: "4",
        creator_code: "ALEX",
        event_type: "REFUND",
        gross_cents: -9999,
        net_cents: -9700,
        commission_rate: 0.25,
        commission_cents: -2425,
        occurred_at: "2026-06-05T00:00:00Z",
        available_at: "2026-06-05T00:00:00Z", // immediately reduces ready
        paid_at: null,
      },
      {
        id: "5",
        creator_code: "ALEX",
        event_type: "PAYOUT",
        gross_cents: 0,
        net_cents: 0,
        commission_rate: 0.25,
        commission_cents: -5000,
        occurred_at: "2026-05-15T00:00:00Z",
        available_at: "2026-05-15T00:00:00Z",
        paid_at: "2026-05-15T00:00:00Z",
      },
    ];

    const summary = summarizeCreatorLedger(events, { now, minPayoutCents: 5000 });
    assert.equal(summary.paidSubscribers, 2);
    assert.equal(summary.renewals, 1);
    assert.equal(summary.refunds, 1);
    assert.equal(summary.readyForPayoutCents, 2425); // 2425 + 2425 - 2425
    assert.equal(summary.pendingBufferCents, 2425);
    assert.equal(summary.lifetimeEarnedCents, 4850);
    assert.equal(summary.paidOutCents, 5000);
    assert.equal(summary.meetsMinimumPayout, false);
    assert.equal(summary.amountToMinimumCents, 2575);
  });

  it("formats USD cents cleanly including negatives", () => {
    assert.equal(formatUsdCents(2425), "$24.25");
    assert.equal(formatUsdCents(0), "$0.00");
    assert.equal(formatUsdCents(-2425), "-$24.25");
  });

  it("tracks Day-1 TRIAL_STARTED without inflating paid count or earnings", () => {
    const trialEvent: CreatorLedgerEvent = {
      id: "t1",
      creator_code: "ALEX",
      event_type: "TRIAL_STARTED",
      subscriber_id: "firebase_uid_123",
      gross_cents: 0,
      net_cents: 0,
      commission_rate: 0.25,
      commission_cents: 0,
      occurred_at: "2026-06-10T00:00:00Z",
      available_at: "2026-06-10T00:00:00Z",
    };

    const summary = summarizeCreatorLedger([trialEvent]);
    assert.equal(summary.trialStarts, 1);
    assert.equal(summary.paidSubscribers, 0);
    assert.equal(summary.lifetimeEarnedCents, 0);
    assert.equal(getLedgerEventStatus(trialEvent), "Trial");
  });

  it("produces stable anonymized Crew # labels without exposing raw IDs", () => {
    const first = formatAnonymizedSubscriberId("firebase_uid_abc");
    const second = formatAnonymizedSubscriberId("firebase_uid_abc");
    const other = formatAnonymizedSubscriberId("firebase_uid_xyz");

    assert.match(first, /^Crew #[0-9a-f]{6}$/);
    assert.equal(first, second);
    assert.notEqual(first, other);
    assert.equal(formatAnonymizedSubscriberId(null), "—");
    assert.equal(formatAnonymizedSubscriberId("   "), "—");
  });

  it("maps RevenueCat product IDs to clean plan labels", () => {
    assert.equal(formatPlanLabel("vela_founding_annual"), "Founding Annual");
    assert.equal(formatPlanLabel("vela_core_annual_web"), "Core Annual");
    assert.equal(formatPlanLabel("vela_core_monthly"), "Core Monthly");
    assert.equal(formatPlanLabel("custom_tier_pro"), "Custom Tier Pro");
    assert.equal(formatPlanLabel(null), null);
  });

  it("counts active trials accurately, dropping converted and canceled trials", () => {
    const events: CreatorLedgerEvent[] = [
      {
        id: "t-open",
        creator_code: "ALEX",
        event_type: "TRIAL_STARTED",
        subscriber_id: "uid_open",
        gross_cents: 0,
        net_cents: 0,
        commission_rate: 0.25,
        commission_cents: 0,
        occurred_at: "2026-06-10T00:00:00Z",
        available_at: "2026-06-10T00:00:00Z",
        note: "Founding Annual",
      },
      {
        id: "t-canceled",
        creator_code: "ALEX",
        event_type: "TRIAL_STARTED",
        subscriber_id: "uid_canceled",
        gross_cents: 0,
        net_cents: 0,
        commission_rate: 0.25,
        commission_cents: 0,
        occurred_at: "2026-06-02T00:00:00Z",
        available_at: "2026-06-02T00:00:00Z",
        note: "Core Monthly",
      },
      {
        id: "c-canceled",
        creator_code: "ALEX",
        event_type: "TRIAL_CANCELED",
        subscriber_id: "uid_canceled",
        gross_cents: 0,
        net_cents: 0,
        commission_rate: 0.25,
        commission_cents: 0,
        occurred_at: "2026-06-08T00:00:00Z",
        available_at: "2026-06-08T00:00:00Z",
        note: "Core Monthly",
      },
      {
        id: "t-conv",
        creator_code: "ALEX",
        event_type: "TRIAL_STARTED",
        subscriber_id: "uid_converted",
        gross_cents: 0,
        net_cents: 0,
        commission_rate: 0.25,
        commission_cents: 0,
        occurred_at: "2026-05-01T00:00:00Z",
        available_at: "2026-05-01T00:00:00Z",
        note: "Founding Annual",
      },
      {
        id: "p-conv",
        creator_code: "ALEX",
        event_type: "INITIAL_PURCHASE",
        subscriber_id: "uid_converted",
        gross_cents: 9999,
        net_cents: 9529,
        commission_rate: 0.25,
        commission_cents: 2382,
        occurred_at: "2026-06-01T00:00:00Z",
        available_at: "2026-07-01T00:00:00Z",
        note: "Founding Annual",
      },
    ];

    const summary = summarizeCreatorLedger(events, {
      now: new Date("2026-06-15T00:00:00Z"),
    });
    assert.equal(summary.trialStarts, 3);
    assert.equal(summary.activeTrials, 1);
    assert.equal(summary.paidSubscribers, 1);
    assert.equal(summary.lifetimeEarnedCents, 2382);
  });
});
