-- Peter: students should see chats from their group members. Within a
-- shared project this already worked (GET /projects/:id/chats has no
-- owner-only filter) -- it was just unreachable until the
-- get_projects_overview fix (20260922_01). This migration extends the
-- GLOBAL "recent chats" list (get_chats_overview, backing GET /chat /
-- AppSidebar) to also include chats in any project the caller can reach
-- via project_members or project_group_grants, not just projects they own.
-- Adds p_user_email (previously not passed to this RPC at all) so
-- group/email matching works; paired with the backend/src/routes/chat.ts
-- change that now passes it.
--
-- Applied directly to Rose.Lawyer (vmdswdlkaxlklgvsvuqi) on 2026-09-22 via
-- the Supabase MCP connector; this file mirrors that change into the repo.

drop function if exists public.get_chats_overview(text, integer);

create or replace function public.get_chats_overview(
  p_user_id text,
  p_limit integer default null,
  p_user_email text default null
)
returns table (
  id uuid,
  project_id uuid,
  user_id text,
  title text,
  created_at timestamptz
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
  accessible_project_ids as (
    select p.id
    from public.projects p
    where p.user_id = p_user_id
       or (
        coalesce(p_user_email, '') <> ''
        and p.user_id <> p_user_id
        and p.shared_with @> jsonb_build_array(p_user_email)
      )
       or p.id in (select project_id from member_project_ids)
       or p.id in (select project_id from group_project_ids)
  )
  select
    c.id,
    c.project_id,
    c.user_id,
    c.title,
    c.created_at
  from public.chats c
  where c.user_id = p_user_id
     or c.project_id in (select id from accessible_project_ids)
  order by c.created_at desc
  limit case
    when p_limit is null then null
    else greatest(1, least(p_limit, 100))
  end;
$$;
