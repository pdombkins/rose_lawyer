alter table public.tabular_reviews add column if not exists run_id uuid;
alter table public.tabular_reviews add column if not exists run_status text not null default 'idle';
alter table public.tabular_reviews add column if not exists run_started_at timestamptz;
do $$ begin
  alter table public.tabular_reviews add constraint tabular_reviews_run_status_check check (run_status in ('idle','running','paused','cancelled'));
exception when duplicate_object then null; end $$;
