-- Allow Day-1 free trial starts in creator_ledger_events so partners can see
-- followers signing up immediately (with $0 commission until converted to paid).

ALTER TABLE creator_ledger_events
  DROP CONSTRAINT IF EXISTS creator_ledger_events_event_type_check;

ALTER TABLE creator_ledger_events
  ADD CONSTRAINT creator_ledger_events_event_type_check CHECK (
    event_type IN (
      'TRIAL_STARTED',
      'INITIAL_PURCHASE',
      'RENEWAL',
      'REFUND',
      'PAYOUT',
      'ADJUSTMENT'
    )
  );
