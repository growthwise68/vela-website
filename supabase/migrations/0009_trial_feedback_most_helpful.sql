-- Vela website: rename trial_feedback.most_used to most_helpful, matching
-- Q3's rewrite ("What's helped you the most?") and its new short-slug stored
-- values (rest_plan / understanding / wellness_score / body_clock / not_used
-- instead of the old full-sentence option text). Only test rows exist in
-- this table, so no value backfill is needed — just the column rename.

alter table public.trial_feedback rename column most_used to most_helpful;
