-- M01 — record when stored credentials are used (Mike OSS #1063, adapted).
-- Rose policy: instructors' (is_admin) credentials are never deleted for
-- being unused; students' are deleted after 30 days without use, with a
-- warning at day 23 (backend/src/lib/credentialSweep.ts).
alter table public.user_api_keys add column if not exists last_used_at timestamptz;
alter table public.user_mcp_connectors add column if not exists last_used_at timestamptz;
alter table public.user_mcp_connectors add column if not exists expiry_warned_at timestamptz;
alter table public.user_api_keys add column if not exists expiry_warned_at timestamptz;
alter table public.user_pats add column if not exists expiry_warned_at timestamptz;

-- The idle clock never starts before tracking began.
insert into public.app_settings (key, value, updated_at)
values ('credential_tracking_started_at', to_jsonb(now()), now())
on conflict (key) do nothing;
