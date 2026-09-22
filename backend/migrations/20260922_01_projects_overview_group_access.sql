-- Fix: get_projects_overview never accounted for project_group_grants
-- (student-group access) or project_members (RBAC P3), only ownership and
-- the legacy shared_with array. Every group project has shared_with = [],
-- so every student -- across every cohort that has used group grants since
-- 2026-07-23 -- got zero rows back from GET /projects (AppSidebar,
-- ProjectsOverview), i.e. no project folders at all, even though
-- project_group_grants / user_group_members were correctly provisioned.
-- Brings this RPC in line with backend/src/lib/access.ts's
-- listAccessibleProjectIds (own ∪ shared_with ∪ project_members ∪ group grants).
--
-- Applied directly to Rose.Lawyer (vmdswdlkaxlklgvsvuqi) on 2026-09-22 via
-- the Supabase MCP connector; this file mirrors that change into the repo.

drop function if exists public.get_projects_overview(text, text);

create or replace function public.get_projects_overview(
  p_user_id text,
  p_user_email text default null
)
returns table (
  id uuid,
  user_id text,
  name text,
  cm_number text,
  practice text,
  shared_with jsonb,
  created_at timestamptz,
  updated_at timestamptz,
  is_owner boolean,
  owner_display_name text,
  owner_email text,
  document_count integer,
  chat_count integer,
  review_count integer
)
language sql
stable
as $$
  with member_project_ids as (
    select pm.project_id
    from public.project_members pm
    where pm.user_id::text = p_user_id
  ),
  caller_group_ids as (
    select ugm.group_id
    from public.user_group_members ugm
    where ugm.user_id::text = p_user_id
       or (
        coalesce(p_user_email, '') <> ''
        and lower(ugm.email) = lower(p_user_email)
      )
  ),
  group_project_ids as (
    select distinct pgg.project_id
    from public.project_group_grants pgg
    where pgg.group_id in (select group_id from caller_group_ids)
  ),
  visible_projects as (
    select p.*
    from public.projects p
    where p.user_id = p_user_id
       or (
        coalesce(p_user_email, '') <> ''
        and p.user_id <> p_user_id
        and p.shared_with @> jsonb_build_array(p_user_email)
      )
       or p.id in (select project_id from member_project_ids)
       or p.id in (select project_id from group_project_ids)
  ),
  document_counts as (
    select d.project_id, count(*)::integer as document_count
    from public.documents d
    where d.project_id in (select vp.id from visible_projects vp)
    group by d.project_id
  ),
  chat_counts as (
    select c.project_id, count(*)::integer as chat_count
    from public.chats c
    where c.project_id in (select vp.id from visible_projects vp)
    group by c.project_id
  ),
  review_counts as (
    select tr.project_id, count(*)::integer as review_count
    from public.tabular_reviews tr
    where tr.project_id in (select vp.id from visible_projects vp)
    group by tr.project_id
  )
  select
    vp.id,
    vp.user_id,
    vp.name,
    vp.cm_number,
    vp.practice,
    vp.shared_with,
    vp.created_at,
    vp.updated_at,
    vp.user_id = p_user_id as is_owner,
    nullif(trim(up.display_name), '') as owner_display_name,
    null::text as owner_email,
    coalesce(dc.document_count, 0) as document_count,
    coalesce(cc.chat_count, 0) as chat_count,
    coalesce(rc.review_count, 0) as review_count
  from visible_projects vp
  left join public.user_profiles up
    on up.user_id::text = vp.user_id
  left join document_counts dc
    on dc.project_id = vp.id
  left join chat_counts cc
    on cc.project_id = vp.id
  left join review_counts rc
    on rc.project_id = vp.id
  order by vp.created_at desc;
$$;
