-- Vela website: end-of-trial feedback survey storage
-- Run in the Supabase SQL editor for the project NEXT_PUBLIC_SUPABASE_URL points to.
--
-- Unlike survey_responses, this table is NOT touched by the anon/publishable
-- key at all: it can hold a real email address and freeform text about a
-- specific person's trial, so both POST /api/feedback and
-- GET /api/feedback/export use SUPABASE_SERVICE_ROLE_KEY (server-only,
-- never shipped to the browser) instead. RLS is enabled with no policies,
-- so the anon key is denied by default — there is nothing for a leaked
-- client-side key to read or write here.

create table if not exists public.feedback_responses (
  id               uuid primary key,
  created_at       timestamptz not null default now(),
  email            text,
  q1_useful        int,
  q2_used          jsonb default '[]'::jsonb,
  q3_roster_fit    int,
  q4_love          text,
  q5_frustrating   text,
  q6_wish          text,
  q7_recommend     int,
  q8_after_trial   text,
  q8_follow_up     text,
  q9_contact_ok    boolean,
  q9_chat_ok       boolean,
  completed        boolean not null default false,
  user_agent       text,
  ip_hash          text
);

-- Speeds up the per-IP rate-limit check in the API route.
create index if not exists feedback_responses_ip_hash_created_at_idx
  on public.feedback_responses (ip_hash, created_at);

alter table public.feedback_responses enable row level security;
-- No policies: every role except service_role (which bypasses RLS entirely)
-- is denied insert/select/update/delete by default.
