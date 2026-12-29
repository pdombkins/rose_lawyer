-- NexaCare: release teaching Library folders per week, like Ostrel (29 Dec 2026).
-- Folders only — the K&S matter (tasks/time) stays live-and-failing from day one
-- by design. The weekly Commence (Admin → Simulation) runs this before sending
-- the week's emails; reads sim_week_folders; idempotent, forward-only.
begin;

delete from public.sim_week_folders where case_id='nexacare';
insert into public.sim_week_folders (case_id, week, folder_name) values
  ('nexacare', 1, 'Case file — NexaCare / Whitegum'),
  ('nexacare', 1, 'Week 1 — Scoping & estimating'),
  ('nexacare', 2, 'Week 2 — Teams, leadership & communication'),
  ('nexacare', 3, 'Week 3 — Process optimisation & design thinking'),
  ('nexacare', 4, 'Week 4 — Data, AI & legal technology'),
  ('nexacare', 5, 'Week 5 — Cyber security & incident response'),
  ('nexacare', 7, 'Week 7 — Demand management & right-sourcing'),
  ('nexacare', 8, 'Week 8 — Ethics, CX & EX'),
  ('nexacare', 9, 'Week 9 — Change management'),
  ('nexacare', 10, 'Week 10 — Group assessment');

create or replace function public.nexacare_release_week(p_week int)
returns jsonb language plpgsql security definer set search_path = public, ks as $fn$
declare v_folders int;
begin
  if p_week < 1 or p_week > 10 then raise exception 'week % is not a NexaCare teaching week', p_week; end if;
  insert into public.library_folder_project_links (folder_id, project_id, linked_by)
  select distinct f.id, mp.project_id, c.ks_content_owner
  from public.sim_cases c
  join public.sim_week_folders wf on wf.case_id = c.id
  join public.library_folders f on f.name = wf.folder_name and f.user_id = c.ks_content_owner::text
  join ks.matter_projects mp on mp.matter_id = any(c.ks_matter_ids)
  where c.id = 'nexacare' and wf.week <= p_week
    and not exists (select 1 from public.library_folder_project_links l
                    where l.folder_id = f.id and l.project_id = mp.project_id);
  get diagnostics v_folders = row_count;
  return jsonb_build_object('week', p_week, 'folders_linked', v_folders);
end $fn$;

revoke all on function public.nexacare_release_week(int) from public, anon, authenticated;

update public.sim_cases set release_fn = 'nexacare_release_week' where id = 'nexacare';

-- Clear the pre-existing always-on links so gating starts clean (no NexaCare
-- week commenced yet, no students — safe). Commence then links per week.
delete from public.library_folder_project_links l
using public.library_folders f
where l.folder_id = f.id
  and f.user_id = 'a3e483e5-0e15-4eec-9bac-a41e364a7e30'
  and f.name in ('Case file — NexaCare / Whitegum','Week 1 — Scoping & estimating','Week 2 — Teams, leadership & communication','Week 3 — Process optimisation & design thinking','Week 4 — Data, AI & legal technology','Week 5 — Cyber security & incident response','Week 7 — Demand management & right-sourcing','Week 8 — Ethics, CX & EX','Week 9 — Change management','Week 10 — Group assessment')
  and l.project_id in (select project_id from ks.matter_projects where matter_id='750e8400-e29b-41d4-a716-446655440001');

commit;
