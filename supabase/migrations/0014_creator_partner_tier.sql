-- Creator Partner Tier: extend creators table with email, firebase_uid, and
-- one-time self-serve invite token so creators can sign in and activate their
-- own hub without manual database updates.
-- Service-role only (existing RLS stays enabled with no public policies).

ALTER TABLE creators
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS firebase_uid TEXT,
  ADD COLUMN IF NOT EXISTS invite_token TEXT,
  ADD COLUMN IF NOT EXISTS invite_consumed_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS creators_email_lower_uidx
  ON creators (LOWER(email))
  WHERE email IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS creators_firebase_uid_uidx
  ON creators (firebase_uid)
  WHERE firebase_uid IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS creators_invite_token_uidx
  ON creators (invite_token)
  WHERE invite_token IS NOT NULL;
