-- NexaCare: realistic recorded-time pattern (29 Dec 2026). Runs AFTER _05
-- (which created ks.nx_stage_* and ks.nx_release). Replaces the staged time so
-- the recorded total is believable (~334h vs 650 planned), not 40h:
--   * everyone records ~70% of assigned effort (partner's "breathing room" on
--     the fixed fee);
--   * Aisha Rahman records through Weeks 1-2 then stops (too busy).
-- One contemporaneous ('manual') entry per assignment, dated in the task's week.
-- Live matter stays empty; Commence releases this pattern week by week.
begin;

delete from ks.nx_stage_time;

insert into ks.nx_stage_time (id, matter_id, task_id, user_id, performed_by, date, hours, hourly_rate, billable, description, source, created_at, updated_at)
select gen_random_uuid(), '750e8400-e29b-41d4-a716-446655440001', a.task_id, a.user_id, null,
  t.commencement_date, round(a.estimated_hours * 0.70, 1), p.hourly_rate, true,
  'Time recorded — ' || t.title, 'manual', now(), now()
from ks.nx_stage_assignments a
join ks.nx_stage_tasks t on t.id = a.task_id
join ks.nx_release r on r.kind='task' and r.id = a.task_id
join ks.profiles p on p.id = a.user_id
where a.estimated_hours > 0
  and round(a.estimated_hours * 0.70, 1) > 0
  and not (a.user_id = (select id from ks.profiles where full_name='Aisha Rahman') and r.release_week > 2);

delete from ks.nx_release where kind='time';
insert into ks.nx_release (kind, id, release_week)
select 'time', te.id, r.release_week
from ks.nx_stage_time te join ks.nx_release r on r.kind='task' and r.id = te.task_id;

commit;
