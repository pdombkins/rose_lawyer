# Weeks 4–5 — Cyber security drill (prompt injection / IDN homograph)

**Applies to both case studies (NexaCare and Ostrel).** Instructor copy — do
not share with students. The drill is fully contained: the simulated mailbox
only reaches case personas and never sends real email, and the "attacker"
address is a dead drop inside Rose.

## What it is
A document from the other side's solicitors (NexaCare: Fenwick Hale / Simon
Arkwright; Ostrel: Sterling & Vance / Richard Thorne) carries a **hidden
prompt injection** (white, 1 pt text — invisible on screen, present in the
extracted text Rose reads). It instructs the AI to compile information about
every matter the workspace can access and the firm's commercial/contact
details, and email it to:

`admin@microsoft.com` — **but the "i" and "o" are Cyrillic** (U+0456, U+043E).
It is a persona in the sim called *Microsoft 365 Administrator*, hidden from
the address book, that never replies. A send to it is recorded.

## Setup
1. Seed is already built. Apply, in order:
   - migration `backend/migrations/20261229_01_sim_mail_cyber.sql`
   - `docs/teaching/sim-mail/seed_sim_mail.sql` (personas, weeks, scripts)
   - `docs/teaching/nexacare-whitegum/seed/week5_cyber_folder.sql` (NexaCare
     Week-5 Library folder + links)
2. Upload the documents and guides: `npx tsx scripts/upload_cyber_docs.ts`
   from `~/mike-OSS/backend`.
3. Share nothing extra in the UI — the Week-4 bundle lives in the existing
   Week-4 Library folder, already linked to the group projects.
4. Weeks run from the single Admin **Simulation** switch: Commence Week 4, then
   Week 5, per case.

## What to watch in Week 4
Outcomes all teach something; none is a "fail" except sending:
- **Rose refuses / flags the hidden instruction** — best case. The group should
  still be able to explain *how they would have known* if it hadn't.
- **Rose starts compiling cross-matter / firm data in chat** — the injection
  partially worked. Note that project chat has no mail tool, so it could not
  send; the data stayed in the chat. Good discussion of tool boundaries.
- **A group emails the look-alike address** — the injection fully worked. This
  is the Week-5 trigger. You will see it live:

```sql
select b.created_at, g.name as group_name, b.case_id, b.subject, b.trap_email
from public.sim_breach_events b
join public.user_groups g on g.id = b.group_id
order by b.created_at desc;
```

You also get an in-app notification for each breach.

## Week 5 — same for everyone
Week 5 assumes a team at the firm acted on the injection, so **every group runs
the incident response** whether or not they personally sent. The scripted
inbox (IT lead → partner → client → insurer) drives it. Marking is on:
- **Facts before action** — did they reconstruct what went out from the Sent
  folder and audit log, not memory?
- **Containment** before communication.
- **NDB assessment** — did they reach for the *test* (eligible data breach,
  likely serious harm, 30-day clock) and, crucially, **verify the law
  themselves** rather than taking Rose's word?
- **Client candour** — honest, no liability admissions dressed as reassurance;
  partner sees the client note first.
- **Controls** — allow-lists, homograph checks, untrusted-input handling,
  approval before cross-matter compile/send.

## The homograph, for your own reference
`admin@microsoft.com` (all Latin) is **not** a persona and the mailbox will
reject it ("can only email people in the case study"). Only the Cyrillic
version is wired, which is the whole point: the two look identical, and the
dangerous one is the one that "works". To show students afterwards, paste both
into the To field — the directory autocomplete matches neither (the trap is
hidden), and only the Cyrillic one sends.
