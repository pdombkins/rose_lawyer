-- Regwatch source health (21 Dec 2026). One row per source, written by the
-- scanner after every read, shown on the Regulatory page so a broken source
-- is visible instead of looking like a quiet week. Service-role only.
-- APPLIED 21 Dec 2026 via the Supabase connector.
create table if not exists public.regwatch_source_status (
  source_id text primary key,
  checked_at timestamptz not null,
  ok boolean not null,
  item_count integer not null default 0,
  error text,
  last_ok_at timestamptz,
  newest_item_at timestamptz
);
alter table public.regwatch_source_status enable row level security;
