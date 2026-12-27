-- Require an MFA-verified session for Kendry & Slate data (27 Dec 2026).
-- The K&S app reads ks.* straight from the database with the user's own
-- token, so Rose's backend MFA check never sees those reads. When an admin
-- has required MFA for everyone (app_settings.mfa_required = true), every ks
-- table also needs the token's assurance level to be aal2. A RESTRICTIVE
-- policy is ANDed with the existing permissive ones, so it narrows access and
-- can never widen it. While the setting is off it changes nothing.

create or replace function public.mfa_required()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select value = 'true'::jsonb from public.app_settings where key = 'mfa_required'),
    false
  );
$$;

revoke all on function public.mfa_required() from public;
grant execute on function public.mfa_required() to authenticated, anon;

do $$
declare t record;
begin
  for t in
    select c.relname
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'ks' and c.relkind = 'r' and c.relrowsecurity
  loop
    execute format('drop policy if exists ks_require_mfa on ks.%I', t.relname);
    execute format(
      'create policy ks_require_mfa on ks.%I as restrictive for all to authenticated
         using (not public.mfa_required() or coalesce(auth.jwt() ->> ''aal'', '''') = ''aal2'')
         with check (not public.mfa_required() or coalesce(auth.jwt() ->> ''aal'', '''') = ''aal2'')',
      t.relname);
  end loop;
end $$;
