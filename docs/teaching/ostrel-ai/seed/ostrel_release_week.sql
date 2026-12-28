-- =====================================================================
-- Ostrel AI — WEEKLY RELEASE — manual fallback only
--
-- You should not need this. Since 28 Dec 2026 the weekly release runs when
-- you press Commence for the week in Admin → Simulation, before that week's
-- emails are sent. The logic lives in the database function
-- public.ostrel_release_week(week) (backend/migrations/20261228_02_sim_weekly_release.sql).
--
-- If you ever need to release a week without sending its emails, change the
-- number on the >>> line and run this in the Supabase SQL editor.
-- Idempotent and forward-only. Weeks: 1 2 3 4 5 7 8 9 10.
-- =====================================================================
select public.ostrel_release_week(
  1   -- >>> TARGET WEEK
);
