alter table public.user_groups add column if not exists response_defaults jsonb;
alter table public.user_groups add column if not exists response_locked boolean not null default false;
alter table public.user_groups add column if not exists response_defaults_updated_at timestamptz;
