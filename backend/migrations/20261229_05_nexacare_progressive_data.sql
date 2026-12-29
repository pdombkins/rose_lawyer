-- NexaCare: progressive K&S matter data, like Ostrel (29 Dec 2026).
-- The matter is live and builds up week by week; the planned-vs-recorded gap
-- widens until, by Week 8-9, it is the full 650h planned vs 40h recorded that
-- students analyse in Week 9. Folders already release per week (migration _04);
-- this adds the tasks / assignments / time.
--
-- Mechanism: snapshot today's data into stage tables, map each row to the
-- teaching week it should appear (tasks by commencement_date; time with its
-- task, never before — FK), then clear the live matter so Commence rebuilds it
-- cumulatively. Self-verifying and atomic: if the mapping doesn't cover every
-- staged row it RAISES and the whole migration rolls back, live data intact.
-- ONE-SHOT: do not re-run after it has cleared the live matter.
begin;

drop table if exists ks.nx_stage_tasks;
drop table if exists ks.nx_stage_assignments;
drop table if exists ks.nx_stage_time;
drop table if exists ks.nx_release;

create table ks.nx_stage_tasks as
  select * from ks.tasks where matter_id='750e8400-e29b-41d4-a716-446655440001';
create table ks.nx_stage_assignments as
  select a.* from ks.task_assignments a join ks.tasks t on t.id=a.task_id
  where t.matter_id='750e8400-e29b-41d4-a716-446655440001';
create table ks.nx_stage_time as
  select te.* from ks.time_entries te join ks.tasks t on t.id=te.task_id
  where t.matter_id='750e8400-e29b-41d4-a716-446655440001';

create table ks.nx_release (kind text, id uuid, release_week int, primary key (kind, id));

insert into ks.nx_release (kind, id, release_week)
select 'task', id,
  case when commencement_date<'2027-02-22' then 1 when commencement_date<'2027-03-01' then 2
       when commencement_date<'2027-03-08' then 3 when commencement_date<'2027-03-15' then 4
       when commencement_date<'2027-03-29' then 5 when commencement_date<'2027-04-05' then 7
       when commencement_date<'2027-04-12' then 8 when commencement_date<'2027-04-19' then 9 else 10 end
from ks.nx_stage_tasks;

insert into ks.nx_release (kind, id, release_week)
select 'assignment', a.id, r.release_week
from ks.nx_stage_assignments a join ks.nx_release r on r.kind='task' and r.id=a.task_id;

insert into ks.nx_release (kind, id, release_week)
select 'time', te.id, greatest(
  case when te.date<'2027-02-22' then 1 when te.date<'2027-03-01' then 2
       when te.date<'2027-03-08' then 3 when te.date<'2027-03-15' then 4
       when te.date<'2027-03-29' then 5 when te.date<'2027-04-05' then 7
       when te.date<'2027-04-12' then 8 when te.date<'2027-04-19' then 9 else 10 end,
  coalesce((select r.release_week from ks.nx_release r where r.kind='task' and r.id=te.task_id), 1))
from ks.nx_stage_time te;

-- Verify every staged row is mapped and within weeks 1..10. Abort if not.
do $$
declare mt int; ma int; mm int;
begin
  select count(*) from ks.nx_stage_tasks into mt;
  select count(*) from ks.nx_stage_assignments into ma;
  select count(*) from ks.nx_stage_time into mm;
  if mt <> (select count(*) from ks.nx_release where kind='task')
     or ma <> (select count(*) from ks.nx_release where kind='assignment')
     or mm <> (select count(*) from ks.nx_release where kind='time')
     or exists (select 1 from ks.nx_release where release_week < 1 or release_week > 10) then
    raise exception 'nexacare release map incomplete — aborting, live data untouched';
  end if;
end $$;

create or replace function public.nexacare_release_week(p_week int)
returns jsonb language plpgsql security definer set search_path = public, ks as $fn$
declare v_folders int; v_tasks int; v_assign int; v_time int;
begin
  if p_week < 1 or p_week > 10 then raise exception 'week % is not a NexaCare teaching week', p_week; end if;

  insert into public.library_folder_project_links (folder_id, project_id, linked_by)
  select distinct f.id, mp.project_id, c.ks_content_owner
  from public.sim_cases c
  join public.sim_week_folders wf on wf.case_id = c.id
  join public.library_folders f on f.name = wf.folder_name and f.user_id = c.ks_content_owner::text
  join ks.matter_projects mp on mp.matter_id = any(c.ks_matter_ids)
  where c.id = 'nexacare' and wf.week <= p_week
    and not exists (select 1 from public.library_folder_project_links l where l.folder_id=f.id and l.project_id=mp.project_id);
  get diagnostics v_folders = row_count;

  insert into ks.tasks select s.* from ks.nx_stage_tasks s
    join ks.nx_release r on r.kind='task' and r.id=s.id where r.release_week <= p_week
  on conflict do nothing;
  get diagnostics v_tasks = row_count;

  insert into ks.task_assignments select s.* from ks.nx_stage_assignments s
    join ks.nx_release r on r.kind='assignment' and r.id=s.id where r.release_week <= p_week
  on conflict do nothing;
  get diagnostics v_assign = row_count;

  insert into ks.time_entries select s.* from ks.nx_stage_time s
    join ks.nx_release r on r.kind='time' and r.id=s.id where r.release_week <= p_week
  on conflict do nothing;
  get diagnostics v_time = row_count;

  return jsonb_build_object('week', p_week, 'folders_linked', v_folders,
    'tasks_released', v_tasks, 'assignments_released', v_assign, 'time_entries_released', v_time);
end $fn$;
revoke all on function public.nexacare_release_week(int) from public, anon, authenticated;

-- Clear the live matter so it starts empty and rebuilds on Commence. The
-- snapshot lives in the stage tables; nothing is lost.
delete from ks.time_entries where matter_id='750e8400-e29b-41d4-a716-446655440001';
delete from ks.task_assignments where task_id in (select id from ks.tasks where matter_id='750e8400-e29b-41d4-a716-446655440001');
delete from ks.tasks where matter_id='750e8400-e29b-41d4-a716-446655440001';

commit;
