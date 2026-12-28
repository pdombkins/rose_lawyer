-- Simulated email (28 Dec 2026). Each student group has a mailbox inside Rose
-- (the Mail page). Case-study stakeholders ("personas") email the groups on a
-- week-by-week script that an admin starts from the Admin page; groups reply
-- in role, and each persona answers in character (scripted follow-up first,
-- otherwise AI from the persona's brief). Nothing is sent outside Rose:
-- addresses are fictional, under *.rose.lawyer, and no mail server is used.
-- Service-role only (the backend enforces group membership).

create table if not exists public.sim_cases (
  id text primary key,                      -- 'nexacare' | 'ostrel'
  title text not null,
  ks_matter_ids uuid[] not null default '{}', -- groups on these K&S matters play this case
  firm_domain text not null,                -- e.g. kendryslate.rose.lawyer
  context text not null default ''          -- shared facts every persona knows
);

create table if not exists public.sim_personas (
  id uuid primary key default gen_random_uuid(),
  case_id text not null references public.sim_cases(id) on delete cascade,
  slug text not null,
  name text not null,
  title text not null default '',
  organisation text not null default '',
  email text not null,
  side text not null default 'third_party' check (side in ('client','counterparty','firm','third_party')),
  brief text not null default '',           -- how they think, write, what they know and do not know
  signature text not null default '',
  ai_replies boolean not null default true,
  unique (case_id, slug),
  unique (case_id, email)
);

create table if not exists public.sim_weeks (
  case_id text not null references public.sim_cases(id) on delete cascade,
  week int not null,
  title text not null default '',
  commenced_at timestamptz,
  commenced_by uuid,
  paused boolean not null default false,
  primary key (case_id, week)
);

-- Pre-drafted emails. trigger:
--   'commence'    sent to every group when the week is commenced (+ delay)
--   'after_reply' sent once to a group after it replies on the thread started
--                 by script `after_key` (+ delay) — replaces the AI reply
--   'after_key'   sent once after script `after_key` was delivered (+ delay)
create table if not exists public.sim_script (
  id uuid primary key default gen_random_uuid(),
  case_id text not null,
  week int not null,
  key text not null,
  persona_id uuid not null references public.sim_personas(id) on delete cascade,
  cc_persona_ids uuid[] not null default '{}',
  subject text not null,
  body_html text not null,
  trigger text not null default 'commence' check (trigger in ('commence','after_reply','after_key')),
  after_key text,
  delay_minutes int not null default 0,
  attachments jsonb not null default '[]',  -- [{ "name": "...", "library_title": "..." }]
  sort int not null default 0,
  unique (case_id, key),
  foreign key (case_id, week) references public.sim_weeks(case_id, week) on delete cascade
);

create table if not exists public.sim_threads (
  id uuid primary key default gen_random_uuid(),
  case_id text not null references public.sim_cases(id) on delete cascade,
  group_id uuid not null references public.user_groups(id) on delete cascade,
  subject text not null,
  script_key text,                          -- the script that started it, if any
  week int,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now()
);
create index if not exists sim_threads_group_idx on public.sim_threads(group_id, last_message_at desc);

create table if not exists public.sim_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.sim_threads(id) on delete cascade,
  case_id text not null,
  group_id uuid not null references public.user_groups(id) on delete cascade,
  week int,
  direction text not null check (direction in ('in','out')),   -- in = to the group
  persona_id uuid references public.sim_personas(id) on delete set null,
  from_user_id uuid,                        -- the student who sent an 'out' message
  from_name text not null,
  from_email text not null,
  to_list jsonb not null default '[]',      -- [{ "name": "...", "email": "..." }]
  cc_list jsonb not null default '[]',
  subject text not null,
  body_html text not null,
  attachments jsonb not null default '[]',
  status text not null check (status in ('draft','scheduled','sent')),
  scheduled_for timestamptz,
  sent_at timestamptz,
  script_key text,
  ai_generated boolean not null default false,
  drafted_by_assistant boolean not null default false,
  in_reply_to uuid references public.sim_messages(id) on delete set null,
  read_by uuid[] not null default '{}',
  flagged boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists sim_messages_group_idx on public.sim_messages(group_id, status, sent_at desc);
create index if not exists sim_messages_due_idx on public.sim_messages(status, scheduled_for) where status = 'scheduled';
create unique index if not exists sim_messages_script_once
  on public.sim_messages(group_id, script_key) where script_key is not null;

alter table public.sim_cases enable row level security;
alter table public.sim_personas enable row level security;
alter table public.sim_weeks enable row level security;
alter table public.sim_script enable row level security;
alter table public.sim_threads enable row level security;
alter table public.sim_messages enable row level security;
