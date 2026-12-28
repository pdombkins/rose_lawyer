-- =====================================================================
-- Ostrel AI — cohort setup. Run ONCE, after the cohort's groups exist.
--
-- Before running:
--   1. Create the groups in Admin → Student groups AS pdombkins@gmail.com
--      (teaching content is visible only to groups created by the owner).
--   2. Give them a common name prefix, e.g. "OSTREL T1 2027 - Group A..F".
--   3. Put that prefix on the line marked >>> below.
--
-- What it does:
--   a. maps every matching group to the Ostrel K&S matter
--      (ks.matter_groups → provisions K&S access via ks.sync_user_memberships);
--   b. gives each group its OWN Rose project, pinned with group_id, so groups
--      cannot see each other's chats and tabular reviews. The auto-created
--      project is pinned to the first group rather than shared by all;
--   c. shares every "(OS ...)" workflow with every member, read-only.
--
-- Afterwards: in Admin → Simulation, press Commence again for the current
-- week. The new projects get the week's Library folder links and the new
-- groups get the week's emails; nothing is sent twice to existing groups.
-- Idempotent. Deletes nothing.
-- =====================================================================
begin;
create temp table af_cfg on commit drop as
select 'OSTREL T1 2027 - Group'::text as prefix   -- >>> GROUP NAME PREFIX
     , 'a3e483e5-0e15-4eec-9bac-a41e364a7e30'::uuid as owner
     , 'af000000-0000-4000-8000-000000000001'::uuid as matter;

create temp table af_groups on commit drop as
select g.id, g.name, row_number() over (order by g.name) as rn
from user_groups g, af_cfg c
where g.name like c.prefix || '%' and g.created_by = c.owner;

do $$ begin
  if (select count(*) from af_groups) = 0 then
    raise exception 'No groups created by the owner match the prefix. Nothing changed.';
  end if;
end $$;

-- b1. Pin the auto-created project to the first group (rename it to match).
update ks.matter_projects mp set group_id = g.id
from af_cfg c, af_groups g
where mp.matter_id = c.matter and mp.auto_created and mp.group_id is null and g.rn = 1;

update projects p set name = 'Ostrel AI — Delaware Flip & Series A — ' || regexp_replace(g.name, '^.*(Group .*)$', '\1')
from ks.matter_projects mp, af_groups g, af_cfg c
where mp.matter_id = c.matter and mp.project_id = p.id and mp.group_id = g.id and g.rn = 1;

-- b2. One pinned project for every other group.
create temp table af_new on commit drop as
select g.id as group_id, gen_random_uuid() as project_id,
       'Ostrel AI — Delaware Flip & Series A — ' || regexp_replace(g.name, '^.*(Group .*)$', '\1') as name
from af_groups g, af_cfg c
where not exists (select 1 from ks.matter_projects mp where mp.matter_id = c.matter and mp.group_id = g.id);

insert into projects (id, user_id, name, practice, visibility, shared_with)
select n.project_id, c.owner::text, n.name, 'Legal Project Management', 'private', '[]'::jsonb from af_new n, af_cfg c;

insert into project_members (project_id, user_id, role, added_by)
select n.project_id, c.owner, 'owner', c.owner from af_new n, af_cfg c on conflict do nothing;

insert into ks.matter_projects (matter_id, project_id, auto_created, group_id)
select c.matter, n.project_id, false, n.group_id from af_new n, af_cfg c;

-- a. Map groups to the matter (fires provisioning and project-grant sync).
insert into ks.matter_groups (matter_id, group_id)
select c.matter, g.id from af_groups g, af_cfg c
where not exists (select 1 from ks.matter_groups mg where mg.matter_id = c.matter and mg.group_id = g.id);

select ks.sync_matter_project(c.matter) from af_cfg c;

-- c. Share the Ostrel workflows with every member, read-only.
insert into workflow_shares (workflow_id, shared_by_user_id, shared_with_email, allow_edit)
select w.id, c.owner::text, lower(m.email), false
from workflows w
cross join af_cfg c
join user_group_members m on m.group_id in (select id from af_groups)
where w.user_id = c.owner::text and w.title like '%(OS %'
  and m.email is not null
  and not exists (select 1 from workflow_shares s where s.workflow_id = w.id and lower(s.shared_with_email) = lower(m.email));

commit;

select p.name, pg.group_id, count(*) over () as projects
from ks.matter_projects mp join projects p on p.id = mp.project_id
left join project_group_grants pg on pg.project_id = p.id
where mp.matter_id = 'af000000-0000-4000-8000-000000000001';
