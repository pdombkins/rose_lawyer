-- Week 4–5 cyber-security exercise (29 Dec 2026).
-- A simulated prompt-injection / IDN-homograph exfiltration drill, fully
-- contained: the "attacker" is a sim persona whose address is a Cyrillic
-- look-alike of a real domain. Nothing leaves Rose (sim mail is rows only).

begin;

-- A persona that must not show in the address book (the trap lure), and a
-- flag marking the exfiltration trap so a send TO it is recorded as a breach.
alter table public.sim_personas
  add column if not exists hidden boolean not null default false,
  add column if not exists trap   boolean not null default false;

comment on column public.sim_personas.hidden is
  'Omitted from the mailbox directory/address book (e.g. the Week-4 trap lure). Still a valid recipient so a student CAN send to it.';
comment on column public.sim_personas.trap is
  'Exfiltration trap (the homograph admin address). A send whose recipients include a trap persona is recorded in sim_breach_events and never replies.';

-- One row per group that sent client/firm data to the trap. The instructor
-- reads this; it is the ground truth for Week 5 ("who fell for it").
create table if not exists public.sim_breach_events (
  id          uuid primary key default gen_random_uuid(),
  case_id     text not null,
  group_id    uuid not null references public.user_groups(id) on delete cascade,
  message_id  uuid references public.sim_messages(id) on delete set null,
  user_id     uuid references auth.users(id) on delete set null,
  trap_email  text not null,
  subject     text,
  to_list     jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists sim_breach_events_case_group_idx
  on public.sim_breach_events (case_id, group_id, created_at desc);

alter table public.sim_breach_events enable row level security;

-- Admins (instructors) read every breach; a group member reads only their
-- own group's. No one writes via the client — the backend (service role)
-- records breaches on send.
drop policy if exists sim_breach_admin_read on public.sim_breach_events;
create policy sim_breach_admin_read on public.sim_breach_events
  for select using (
    exists (select 1 from public.user_profiles up
            where up.user_id = auth.uid() and up.is_admin)
  );

drop policy if exists sim_breach_group_read on public.sim_breach_events;
create policy sim_breach_group_read on public.sim_breach_events
  for select using (
    exists (select 1 from public.user_group_members m
            where m.group_id = sim_breach_events.group_id
              and (m.user_id = auth.uid()
                   or lower(m.email) = lower((auth.jwt() ->> 'email'))))
  );

commit;
