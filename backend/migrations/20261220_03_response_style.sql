alter table public.user_profiles add column if not exists response_style jsonb not null default '{}'::jsonb;
alter table public.user_profiles add column if not exists response_language text;
