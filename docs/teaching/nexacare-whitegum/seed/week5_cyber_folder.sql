-- NexaCare Week 5 Library folder (Cyber security & incident response) and the
-- project links for the Week 4–5 cyber drill. Idempotent.
--
-- The Week-4 bundle and the Week-5 guide must be reachable by the assistant
-- INSIDE a group's matter project (buildProjectDocContext reads project docs),
-- so both folders are linked to every Rose project mapped to the NexaCare
-- matter in ks.matter_projects. Re-run after provisioning new groups.
begin;

-- Owner = pdombkins@gmail.com (same owner as the other teaching folders).
insert into public.library_folders (user_id, name)
select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', 'Week 5 — Cyber security & incident response'
where not exists (
  select 1 from public.library_folders
  where user_id = 'a3e483e5-0e15-4eec-9bac-a41e364a7e30'
    and name = 'Week 5 — Cyber security & incident response'
);

-- Link Week 4 and Week 5 folders to every NexaCare group project.
with folders as (
  select id from public.library_folders
  where user_id = 'a3e483e5-0e15-4eec-9bac-a41e364a7e30'
    and name in ('Week 4 — Data, AI & legal technology',
                 'Week 5 — Cyber security & incident response')
),
projects as (
  select distinct mp.project_id
  from ks.matter_projects mp
  where mp.matter_id = '750e8400-e29b-41d4-a716-446655440001'  -- NexaCare
)
insert into public.library_folder_project_links (folder_id, project_id, linked_by)
select f.id, p.project_id, 'a3e483e5-0e15-4eec-9bac-a41e364a7e30'
from folders f cross join projects p
where not exists (
  select 1 from public.library_folder_project_links l
  where l.folder_id = f.id and l.project_id = p.project_id
);

commit;
