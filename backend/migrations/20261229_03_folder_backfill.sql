-- Auto-fill a late group's Library folders (29 Dec 2026).
-- When a new group's Rose project is created for a teaching matter, link that
-- case's Library folders for every week ALREADY COMMENCED (week 0 = always-on),
-- so a group added after term has started immediately sees the content up to
-- the current week — no re-commence needed. Weekly Commence still handles
-- existing groups going forward. Idempotent.
begin;

-- Week → Library folder map, per case. week 0 = always available.
create table if not exists public.sim_week_folders (
  case_id     text not null,
  week        int  not null,
  folder_name text not null,
  primary key (case_id, week, folder_name)
);

insert into public.sim_week_folders (case_id, week, folder_name) values
  ('nexacare', 0, 'Case file — NexaCare / Whitegum'),
  ('nexacare', 0, 'Week 4 — Data, AI & legal technology'),
  ('nexacare', 0, 'Week 5 — Cyber security & incident response'),
  ('nexacare', 0, 'Week 8 — Ethics, CX & EX'),
  ('nexacare', 0, 'Week 9 — Change management'),
  ('ostrel', 1, 'Ostrel — Case file'),
  ('ostrel', 1, 'Ostrel — Week 1 — Scoping & estimating'),
  ('ostrel', 2, 'Ostrel — Week 2 — Teams, leadership & communication'),
  ('ostrel', 3, 'Ostrel — Week 3 — Process & design thinking'),
  ('ostrel', 4, 'Ostrel — Week 4 — Data, AI & legal technology'),
  ('ostrel', 5, 'Ostrel — Week 5 — Recap'),
  ('ostrel', 7, 'Ostrel — Week 7 — Demand management & right-sourcing'),
  ('ostrel', 8, 'Ostrel — Week 8 — Ethics, CX & EX'),
  ('ostrel', 9, 'Ostrel — Week 9 — Change management'),
  ('ostrel', 10, 'Ostrel — Week 10 — Group assessment')
on conflict do nothing;

-- The teaching-content owner whose Library folders these are.
alter table public.sim_cases add column if not exists ks_content_owner uuid;
update public.sim_cases set ks_content_owner = 'a3e483e5-0e15-4eec-9bac-a41e364a7e30' where ks_content_owner is null;

-- Link the right folders to one newly-created project.
create or replace function public.backfill_project_folders(p_project_id uuid)
returns int language plpgsql security definer set search_path = public, ks as $fn$
declare v_n int;
begin
  insert into public.library_folder_project_links (folder_id, project_id, linked_by)
  select distinct f.id, p_project_id, c.ks_content_owner
  from ks.matter_projects mp
  join public.sim_cases c on mp.matter_id = any(c.ks_matter_ids)
  join public.sim_week_folders wf on wf.case_id = c.id
  join public.library_folders f on f.name = wf.folder_name and f.user_id = c.ks_content_owner::text
  where mp.project_id = p_project_id
    and (
      wf.week = 0
      or exists (select 1 from public.sim_weeks w
                 where w.case_id = c.id and w.week = wf.week and w.commenced_at is not null)
    )
    and not exists (select 1 from public.library_folder_project_links l
                    where l.folder_id = f.id and l.project_id = p_project_id);
  get diagnostics v_n = row_count;
  return v_n;
end $fn$;

create or replace function public.trg_backfill_project_folders()
returns trigger language plpgsql as $fn$
begin
  perform public.backfill_project_folders(new.project_id);
  return new;
end $fn$;

drop trigger if exists matter_projects_backfill_folders on ks.matter_projects;
create trigger matter_projects_backfill_folders
  after insert on ks.matter_projects
  for each row execute function public.trg_backfill_project_folders();

revoke all on function public.backfill_project_folders(uuid) from public, anon, authenticated;

commit;
