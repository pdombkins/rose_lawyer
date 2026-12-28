-- ============================================================================
-- reanchor_calendar.sql — roll the NexaCare / Whitegum teaching calendar
-- ============================================================================
--
-- WHAT IT DOES
--   Shifts every dated item in the matter tracker (`list_items.due_at`) by a
--   whole number of weeks, so that the in-narrative "crisis Monday" lands on
--   the Monday you nominate below. Because the shift is always a multiple of
--   7 days, weekdays, times of day and the five-business-day MediTrax gap are
--   all preserved exactly.
--
-- HOW TO USE
--   1. Set `target_monday` to the Monday you want the crisis to fall on.
--      That is the Monday of the week in which you TEACH the crisis — Week 2
--      in the standard running order (teams / leadership / delegation under
--      pressure). The MediTrax deadline then closes at 5:00pm on the Monday
--      one week later.
--   2. Run the whole file in the Supabase SQL editor against the Rose project
--      (ref `vmdswdlkaxlklgvsvuqi`). It prints a before/after table.
--   3. Sanity-check the output: every task should sit on the target Monday,
--      the two deadlines on the Monday after it.
--
-- HISTORY OF ANCHORS
--   2025-09-08  original in-narrative date (still used by the source documents)
--   2026-07-20  first live-calendar roll
--   2026-09-21  T3 2026 — crisis in Week 2 (teaching period 14 Sep – 20 Nov)
--   2027-02-22  T1 2027 — crisis in Week 2 (Week 1 = 15 Feb). Applied 28 Dec 2026 by SQL
--               that kept Sydney clock times across the daylight-saving change
--               (a plain interval shift moves 12:15 AEST to 13:15 AEDT). K&S
--               NexaCare data (now the ks schema in this project) moved +76 weeks.
--
-- THE K&S DATABASE IS SEPARATE AND MUST BE ROLLED SEPARATELY.
--   `kjjjlawgemmqaxgawaoe` ("Kendry & Slate OS") holds the firm-side evidence
--   for Week 9. It was rolled +54 weeks on 2026-08-28 so that its NexaCare
--   matter runs 14 Sep - 6 Nov 2026, i.e. it fails across Weeks 1-8 while the
--   class watches, and five of the seven matters are live during term.
--   This script does NOT touch it. To roll K&S, shift EVERY date column by the
--   same whole number of weeks:
--       matters.start_date, matters.end_date
--       tasks.due_date, tasks.completed_at, tasks.commencement_date
--       time_entries.date
--       calendar_events.start_time, calendar_events.end_time
--   `matter_time_ledger` is a VIEW over time_entries - updating it errors.
--   Triggers recompute matter dates and tasks.actual_hours after the shift, so
--   re-read the Week 9 figures afterwards rather than assuming they held.
-- ============================================================================

begin;

with params as (
  -- vvv EDIT THIS LINE ONLY vvv
  select date '2026-09-21' as target_monday
  -- ^^^ EDIT THIS LINE ONLY ^^^
),
current_anchor as (
  -- the earliest dated item is, by construction, the crisis Monday
  select (min(due_at) at time zone 'Australia/Sydney')::date as anchor
  from list_items
  where due_at is not null
),
shift as (
  select (p.target_monday - c.anchor) as days
  from params p, current_anchor c
)
update list_items li
   set due_at = li.due_at + (select days from shift) * interval '1 day'
 where li.due_at is not null;

-- Guard: refuse to leave the data in a non-Monday state.
do $$
declare
  bad int;
begin
  select count(*) into bad
    from list_items
   where due_at is not null
     and extract(isodow from (due_at at time zone 'Australia/Sydney')) <> 1;
  if bad > 0 then
    raise exception
      'Re-anchor aborted: % dated items would not land on a Monday. Check that target_monday really is a Monday.', bad;
  end if;
end $$;

commit;

-- Result
select to_char(due_at at time zone 'Australia/Sydney', 'Dy DD Mon YYYY HH24:MI') as sydney_time,
       kind,
       count(*)                    as rows,
       count(distinct project_id)  as projects,
       min(title)                  as example
  from list_items
 where due_at is not null
 group by 1, 2
 order by min(due_at);
