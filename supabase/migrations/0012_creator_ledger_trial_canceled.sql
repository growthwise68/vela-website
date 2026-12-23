-- Track silent free-trial cancellations so the Partner Dashboard's
-- "Active Trials" count drops immediately when someone cancels before paying,
-- without showing trial/canceled noise in the paid commission ledger table.

ALTER TABLE creator_ledger_events
  DROP CONSTRAINT IF EXISTS creator_ledger_events_event_type_check;

ALTER TABLE creator_ledger_events
  ADD CONSTRAINT creator_ledger_events_event_type_check CHECK (
    event_type IN (
      'TRIAL_STARTED',
      'TRIAL_CANCELED',
      'INITIAL_PURCHASE',
      'RENEWAL',
      'REFUND',
      'PAYOUT',
      'ADJUSTMENT'
    )
  );
