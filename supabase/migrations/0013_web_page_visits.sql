CREATE TABLE IF NOT EXISTS public.web_page_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  visit_day date NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')::date,
  pathway text NOT NULL CHECK (pathway IN ('web_paid_first', 'crew_referral', 'creator_affiliate')),
  path text NOT NULL,
  ref_code text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  visitor_day_hash text NOT NULL
);

CREATE INDEX IF NOT EXISTS web_page_visits_day_pathway_idx
  ON public.web_page_visits (visit_day DESC, pathway);

CREATE INDEX IF NOT EXISTS web_page_visits_ref_code_idx
  ON public.web_page_visits (ref_code, visit_day DESC)
  WHERE ref_code IS NOT NULL;

ALTER TABLE public.web_page_visits ENABLE ROW LEVEL SECURITY;
