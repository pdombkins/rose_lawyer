-- Scorecard refinements: AI-graded evidence, grading criteria, transcript-only.
alter table public.scorecard_activities add column if not exists criteria text;

alter table public.scorecard_scores add column if not exists ai_points int;
alter table public.scorecard_scores add column if not exists ai_reasoning text;
alter table public.scorecard_scores add column if not exists ai_model text;
alter table public.scorecard_scores add column if not exists ai_evaluated_at timestamptz;

-- precedence: instructor override > AI evaluation > telemetry auto
alter table public.scorecard_scores drop column if exists final_points;
alter table public.scorecard_scores add column final_points int
  generated always as (coalesce(manual_points, ai_points, auto_points)) stored;

-- transcripts/diagrams only, no audio stored
alter table public.scorecard_evidence drop constraint if exists scorecard_evidence_kind_check;
alter table public.scorecard_evidence add constraint scorecard_evidence_kind_check
  check (kind in ('photo','transcript','text'));
