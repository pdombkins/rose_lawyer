-- Gamified group scorecard + semester leaderboard
-- Design: docs/design/2026-12-30_scorecard_design.md

-- 1. Teaching-week calendar (per case). No Week 6 (flex). W5 window runs through
--    the flex week so late work still counts toward W5.
create table if not exists public.scorecard_weeks (
  case_id    text not null,
  week       int  not null,
  starts_on  date not null,
  ends_on    date not null,
  label      text,
  primary key (case_id, week)
);

-- 2. Rubric (editable data, not code). One row per activity per case/week.
create table if not exists public.scorecard_activities (
  id              uuid primary key default gen_random_uuid(),
  case_id         text not null,
  week            int  not null,
  activity_key    text not null,
  label           text not null,
  detect_type     text not null default 'manual'
    check (detect_type in ('workflow','tabular','email','verify','trap_avoided',
                           'engagement','manual','evidence_photo','evidence_transcript')),
  detect_ref      text,
  points_attempt  int not null default 1,
  points_standard int not null default 0,
  points_bonus    int not null default 0,
  sort            int not null default 0,
  active          boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (case_id, week, activity_key)
);

-- 3. Scores: one row per group x activity. auto_* set by the engine; manual_points
--    overrides when set. final_points is generated.
create table if not exists public.scorecard_scores (
  id             uuid primary key default gen_random_uuid(),
  case_id        text not null,
  group_id       uuid not null references public.user_groups(id) on delete cascade,
  week           int  not null,
  activity_key   text not null,
  auto_attempt   boolean not null default false,
  auto_standard  boolean not null default false,
  auto_bonus     boolean not null default false,
  auto_points    int not null default 0,
  manual_points  int,
  manual_note    text,
  final_points   int generated always as (coalesce(manual_points, auto_points)) stored,
  updated_by     uuid,
  updated_at     timestamptz not null default now(),
  unique (case_id, group_id, week, activity_key)
);
create index if not exists scorecard_scores_grp on public.scorecard_scores(case_id, group_id, week);

-- 4. Evidence uploaded by groups (photos of paper work, audio of discussions, transcripts).
create table if not exists public.scorecard_evidence (
  id              uuid primary key default gen_random_uuid(),
  case_id         text not null,
  group_id        uuid not null references public.user_groups(id) on delete cascade,
  week            int  not null,
  activity_key    text not null,
  kind            text not null check (kind in ('photo','audio','transcript','text')),
  r2_key          text,
  file_name       text,
  mime            text,
  bytes           bigint,
  transcript_text text,
  uploaded_by     uuid,
  created_at      timestamptz not null default now()
);
create index if not exists scorecard_evidence_grp on public.scorecard_evidence(case_id, group_id, week, activity_key);

-- 5. Map each group project to its case (nexacare/ostrel) via the matter it belongs to.
create or replace view public.scorecard_project_case as
select mp.project_id, mp.group_id, c.id as case_id
from ks.matter_projects mp
join public.sim_cases c on mp.matter_id = any (c.ks_matter_ids)
where mp.group_id is not null;

-- 6. Seed the T1 2027 teaching-week calendar for both cases.
insert into public.scorecard_weeks (case_id, week, starts_on, ends_on, label) values
  ('nexacare', 1,'2027-02-15','2027-02-21','Week 1'),
  ('nexacare', 2,'2027-02-22','2027-02-28','Week 2'),
  ('nexacare', 3,'2027-03-01','2027-03-07','Week 3'),
  ('nexacare', 4,'2027-03-08','2027-03-14','Week 4'),
  ('nexacare', 5,'2027-03-15','2027-03-28','Week 5'),
  ('nexacare', 7,'2027-03-29','2027-04-04','Week 7'),
  ('nexacare', 8,'2027-04-05','2027-04-11','Week 8'),
  ('nexacare', 9,'2027-04-12','2027-04-18','Week 9'),
  ('nexacare',10,'2027-04-19','2027-04-26','Week 10'),
  ('ostrel',   1,'2027-02-15','2027-02-21','Week 1'),
  ('ostrel',   2,'2027-02-22','2027-02-28','Week 2'),
  ('ostrel',   3,'2027-03-01','2027-03-07','Week 3'),
  ('ostrel',   4,'2027-03-08','2027-03-14','Week 4'),
  ('ostrel',   5,'2027-03-15','2027-03-28','Week 5'),
  ('ostrel',   7,'2027-03-29','2027-04-04','Week 7'),
  ('ostrel',   8,'2027-04-05','2027-04-11','Week 8'),
  ('ostrel',   9,'2027-04-12','2027-04-18','Week 9'),
  ('ostrel',  10,'2027-04-19','2027-04-26','Week 10')
on conflict (case_id, week) do update
  set starts_on=excluded.starts_on, ends_on=excluded.ends_on, label=excluded.label;
