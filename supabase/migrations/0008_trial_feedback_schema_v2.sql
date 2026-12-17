-- Vela website: revise trial_feedback for the merged "used most" question
-- and the removal of the contact/chat-opt-in question.
-- Run in the same Supabase project as 0007_trial_feedback.sql, after it.
--
-- trial_feedback is brand new with no rows to preserve, so this just
-- reshapes the columns in place rather than migrating any data.

alter table public.trial_feedback
  drop column if exists features_used,
  drop column if exists love_or_wish,
  drop column if exists can_contact,
  drop column if exists wants_chat,
  add column if not exists most_used text;

alter table public.trial_feedback
  rename column frustrations to frustrations_or_missing;
