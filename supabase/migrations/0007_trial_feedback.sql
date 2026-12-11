-- Vela website: end-of-trial feedback survey storage (/trial-feedback)
-- Run in the Supabase SQL editor for the project NEXT_PUBLIC_SUPABASE_URL points to
-- (the same project survey_responses / waitlist_signups already live in).
--
-- Backs POST /api/trial-feedback: one insert per completed survey (never
-- updated afterwards, and a second submission from the same email is a
-- second row, not an upsert — by design, per spec).

create table if not exists public.trial_feedback (
  id             uuid primary key default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  email          text,
  platform       text,
  plan           text,
  flying         text,
  usefulness     int,
  features_used  jsonb default '[]'::jsonb,
  roster_fit     int,
  love_or_wish   text,
  frustrations   text,
  nps            int,
  intent         text,
  change_mind    text,
  can_contact    boolean,
  wants_chat     boolean
);

alter table public.trial_feedback enable row level security;

-- Insert-only: the anon/publishable key can create a row and nothing else.
-- No select/update/delete policy exists for any role except service_role
-- (which bypasses RLS), so this table is never readable through the public
-- key even though it holds a real email address.
create policy "anon can insert trial feedback"
  on public.trial_feedback
  for insert
  to anon
  with check (true);
