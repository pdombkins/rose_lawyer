-- Instructor-only projects (Ostrel + NexaCare) — APPLIED to prod 2026-12-30.
-- Two projects owned by Peter, each linked to ALL that case's student Library
-- folders PLUS a dedicated instructor-materials folder (lecturer guides,
-- runsheets, answer keys). Granted to the "Instructors & reviewers" group
-- (Jason Mendelson is a member). Students never see these projects.
-- Folder UUIDs are production-specific. Lecturer docs are uploaded by
-- backend/scripts/upload_instructor_materials.ts.
insert into public.user_groups (id, name, description, created_by)
values ('cc000000-0000-4000-8000-000000000001','Instructors','Staff and invited reviewers — access to instructor-only materials','a3e483e5-0e15-4eec-9bac-a41e364a7e30')
on conflict (id) do nothing;
insert into public.user_group_members (group_id, email, user_id, added_by)
select 'cc000000-0000-4000-8000-000000000001','jasonmendelson@gmail.com','0f9b9e96-d17d-4aa2-b18d-89db7d6c8367','a3e483e5-0e15-4eec-9bac-a41e364a7e30'
where not exists (select 1 from public.user_group_members m where m.group_id='cc000000-0000-4000-8000-000000000001' and m.user_id='0f9b9e96-d17d-4aa2-b18d-89db7d6c8367');
insert into public.projects (id, user_id, name) values
 ('cc000000-0000-4000-8000-000000000002','a3e483e5-0e15-4eec-9bac-a41e364a7e30','Ostrel AI — Instructor materials'),
 ('cc000000-0000-4000-8000-000000000003','a3e483e5-0e15-4eec-9bac-a41e364a7e30','NexaCare / Whitegum — Instructor materials')
on conflict (id) do nothing;
insert into public.project_group_grants (project_id, group_id, role, added_by)
select v.pid,'cc000000-0000-4000-8000-000000000001','editor','a3e483e5-0e15-4eec-9bac-a41e364a7e30'
from (values ('cc000000-0000-4000-8000-000000000002'::uuid),('cc000000-0000-4000-8000-000000000003'::uuid)) v(pid)
where not exists (select 1 from public.project_group_grants g where g.project_id=v.pid and g.group_id='cc000000-0000-4000-8000-000000000001');
-- instructor-materials folders + all student-folder links: see git history / DB.
