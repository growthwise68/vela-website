-- Creator / influencer commission ledger.
-- Stores negotiated per-creator commission rates, payout terms, and verified
-- RevenueCat payment/renewal/refund/payout events.
-- Service-role only (no public policies).

CREATE TABLE IF NOT EXISTS creators (
  code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  commission_rate NUMERIC(5,4) NOT NULL CHECK (commission_rate > 0 AND commission_rate <= 1),
  payout_window_months INTEGER NOT NULL DEFAULT 12 CHECK (payout_window_months > 0),
  refund_buffer_days INTEGER NOT NULL DEFAULT 30 CHECK (refund_buffer_days >= 0),
  min_payout_cents INTEGER NOT NULL DEFAULT 5000 CHECK (min_payout_cents >= 0),
  dashboard_token TEXT NOT NULL UNIQUE,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS creator_ledger_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_code TEXT NOT NULL REFERENCES creators(code) ON DELETE RESTRICT,
  rc_event_id TEXT UNIQUE,
  event_type TEXT NOT NULL CHECK (
    event_type IN ('INITIAL_PURCHASE', 'RENEWAL', 'REFUND', 'PAYOUT', 'ADJUSTMENT')
  ),
  subscriber_id TEXT,
  gross_cents INTEGER NOT NULL DEFAULT 0,
  net_cents INTEGER NOT NULL DEFAULT 0,
  commission_rate NUMERIC(5,4) NOT NULL,
  commission_cents INTEGER NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  available_at TIMESTAMPTZ NOT NULL,
  paid_at TIMESTAMPTZ,
  note TEXT
);

CREATE INDEX IF NOT EXISTS creator_ledger_events_creator_occurred_idx
  ON creator_ledger_events (creator_code, occurred_at DESC);

CREATE INDEX IF NOT EXISTS creator_ledger_events_subscriber_idx
  ON creator_ledger_events (creator_code, subscriber_id, event_type);

ALTER TABLE creators ENABLE ROW LEVEL SECURITY;
ALTER TABLE creator_ledger_events ENABLE ROW LEVEL SECURITY;
