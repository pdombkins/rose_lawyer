# LAWS3850 Week 9 — run sheet

Transformation and change management · NexaCare/Whitegum · Kendry & Slate
**Runs Monday 9 November 2026 (Week 9, T3 2026).**


## What this week is

**Five workflows** (one hour), a change-management playbook (12 rules), five
templates and twelve Library documents in one folder — **Week 9 — Change
management**. The group deliverable is a change management approach for
implementing the Week-8 client happy path on the NexaCare matter.

Week 8 asked *what should the client experience be*. Week 9 asks *why would
anyone actually change how they work*, and makes students answer it with the
firm's own data rather than with adjectives.

| | Week 8 | Week 9 |
|---|---|---|
| Workflows | 5 | 5 |
| Evidence base | K&S tasks, time ledger, rates | The same, plus the ledger's `source` column — how time was captured, not just how much |
| Rose features | Agent runtime, tabular, Deep-verify, KB, playbooks, clauses, lists, export | Agent runtime, tabular (10 typed columns), KB, playbooks, clauses, lists, export, process report |
| Deliverable | CX/EX remediation pack | Change pack (8 sections + measurement appendix) |

## The evidence this week runs on

Re-verified against the live database on 28 August 2026, after the whole K&S
dataset was rolled forward 54 weeks (see *Anchoring* below). The matter now runs
**14 Sep – 6 Nov 2026** — Week 1 to Week 8 of term — so students watch it fail in
real time instead of reading a post-mortem, and by Week 9 every task is overdue:

- NexaCare: **49 tasks, 2 completed, all 49 past their due date** by Week 9
- **650 estimated hours** in the task plan against **27 hours ever recorded**
- **45 of 49 tasks carry zero recorded time**
- Firm-wide time ledger by source: **0 contemporaneous, 275 adjustment,
  32 auto-sync** (adjustments net to **−519.5 hours**)
- Matter team assignments: Rossi (paralegal, 27) · Chen (SA, 25) ·
  Rahman (JA, 24) · Bentley (partner, 17)

> **Two figures changed on 28 Aug 2026 and the old ones are in circulation.**
> (1) "0 completed" was always an artefact: two tasks were stored as `Completed`
> with a capital C, which every case-sensitive check in the app missed. Status
> casing is now normalised, so the honest number is **2 of 49**.
> (2) `tasks.actual_hours` had drifted to 22 against a time ledger of 27; rolling
> the dates fired `trg_time_entries_after_refresh`, which recomputed it. Task
> hours and the ledger now agree at **27**, which is what this run sheet always
> claimed. The per-person est/act hour splits previously listed here were
> computed on a different basis and no longer reconcile — **re-derive them from
> the live data before quoting them**.

The matter is planned but not tracked, and time is reconstructed rather than
recorded. That is the burning platform, and it is genuine — nothing was
staged for this week.

**Do not give students these numbers.** Workflow 1 makes them find them. A
case for change someone handed you is not a case for change you can defend
when a partner pushes back, and being pushed back on is the entire skill.

### Anchoring — read before re-dating anything

The K&S dataset is anchored to the same in-narrative crisis day as the Rose
matter tracker: **Mon 8 Sep 2025 (original) → Mon 21 Sep 2026 (T3 2026)**, a
shift of exactly 54 weeks, so every weekday survives. That single shift is what
makes the firm's book of work read as *current* during term:

| Matter | Runs | During term |
|---|---|---|
| Group B — Barangaroo West Tower | 14 Jun – 19 Jul 2026 | recently closed out |
| Group C — Meridian Property | 14 Jul – 21 Aug 2026 | recently closed out |
| Group A — CloudTech | 14 May – 22 Sep 2026 | wrapping up in W2 |
| Group D — Australian Mining | 14 Aug – 28 Sep 2026 | live, closing W3 |
| Group E — Global Logistics | 14 Sep – 29 Oct 2026 | live across W1–W7 |
| **NexaCare — Whitegum** | **14 Sep – 6 Nov 2026** | **live, failing, W1–W8** |
| Group F — TechFlow | 14 Oct 2026 – 7 Jan 2027 | live, runs past term |

Five matters are live while the course runs, which is the point: NexaCare's
failure only reads as failure against colleagues who are delivering. To re-anchor
for a future term, shift **every** date column by a whole number of weeks —
`matters.start_date/end_date`, `tasks.due_date/completed_at/commencement_date`,
`time_entries.date`, `calendar_events.start_time/end_time`. `matter_time_ledger`
is a **view** over `time_entries`, so do not try to update it; and note that
triggers on `tasks` and `time_entries` recompute matter dates and `actual_hours`
after the shift.

## Setup before class

**All of this is done as at 31 July 2026** — recorded here so the week can be
rebuilt from scratch.

1. **Run the seed** — `seed/week9.sql` in the Supabase SQL editor. Idempotent,
   so re-running is safe. Then `seed/share_to_cohort.sql`, which is what makes
   the workflows visible to students at all.
2. **Library reference notes** (uploaded, and indexed to the knowledge base by
   calling `POST /library/:documentId/index` — note there is **no UI button**
   for indexing):
   - `01-change-frameworks-reference.docx` — Kotter's eight errors, D×V×F>R,
     Rogers, Vroom, ADKAR, the aphorisms used as tests
   - `02-change-in-law-firms.docx` — Rogers & Bell; the six structural
     barriers named
   - `03-measuring-change.docx` — method note for the `ks_*` tools; contains
     the method, deliberately not the answers
   - `04-nexacare-change-brief.docx` — the scenario; hand this one to students
     first
   - `00-student-guide-week9.docx` — hand this to students first
3. **The seven persona documents** from `week9-library/docx/personas/`, as
   **separate** Library documents. They are the rows for the tabular workflow,
   so they cannot be combined into one file.
4. **`week8_v2.sql` has been run** (31 July). Groups will have their own
   Week-8 happy path, which is the thing this week implements.

## The 60-minute flow — five activities

Harmonised 31 July 2026. Week 9 was built with ten workflows, which is about
two hours. It is now **five**; the other five were deleted.

| Min | Activity | Workflow |
|---|---|---|
| 0–12 | **Find the burning platform.** Groups query K&S themselves. Do not preview the result — the moment the plan-versus-actual ratio lands is the lesson. Includes the D×V×F scorecard. | Change urgency — the evidence |
| 12–22 | **Who moves first.** Coalition against Kotter's four tests, personas onto Rogers' curve. Force the question: who is your design audience? | Guiding coalition & diffusion map |
| 22–34 | **Impact.** The tabular grid across all seven personas. The two columns that matter are "what they lose" and "adoption signal". | Change impact assessment (tabular) |
| 34–45 | **Ninety days.** Three engineered wins with baselines, targets, dates — and the anti-victory line. | Quick wins — 90 day plan |
| 45–60 | **Deliverable.** Assemble, golden-thread table, export the Process report. | Week 9 change pack |

Resistance and motivation are now covered inside the impact assessment's
"what they lose" column and the discussion, rather than as separate runs.

## Facilitation prompts

- The data says 650 planned hours and 27 recorded. Give me three explanations
  other than "the team is lazy". Which one would you bet on, and what one
  query would settle it?
- Lily Chen says every hour on process comes off her target. She is right.
  What is your answer that is not "communicate the benefits harder"?
- Your impact assessment says the paralegal loses nothing. Read her second
  quote again.
- Priya Iyer isn't on this matter and doesn't care. Why is she the most
  important person in the room?
- **Why would James Bentley do this?** Not should. Would.
- Who benefits from time being recorded contemporaneously — the firm, or the
  client? Are those the same answer?

## What to expect

- **Groups will over-invest in the vision and under-invest in urgency.** It is
  the enjoyable term. The D×V×F scorecard template exists to make that visible
  to them rather than being told.
- **Almost every group's first impact assessment will record no loss for
  anyone.** The column prompt pushes back, and the playbook rule marks it as a
  defect. Let the workflow deliver that criticism rather than delivering it
  yourself.
- **Time recording is a genuine ethical thread, not just an efficiency one.**
  A ledger of 0 contemporaneous entries and 275 adjustments raises questions
  under ASCR r 4 and the costs-disclosure obligations they covered earlier. If
  a group reaches that on their own, follow it.

## Assessment artefacts

The **change pack** from activity 5 — eight sections, ten pages excluding
appendices, with a measurement appendix listing every baseline and the tool
call that produced it.

Ask for the **Process report** export rather than the Output report. For a
change plan the visible reasoning, the partner-review verdicts and the
inference levels are more informative to mark than the polished output, and
they show whether the group actually queried the data or asserted around it.

The golden-thread traceability table in the pack is the fastest thing to mark:
every intervention traced to a documented problem, every problem to an
intervention or an explicit decision not to act. Recommendations with no
problem behind them are solutions the group brought with them.

## Notes

**Read scoping.** Students see their own group's matter plus the shared
NexaCare matter. Cross-matter comparison is therefore not available to them —
`03-measuring-change.md` tells them to state that as a constraint rather than
write around it. Instructors are admins and see everything.

**`ks_record_time_entry` is approval-gated.** If an exercise leads a group to
write a time entry, they will hit the approval gate. Have them read what they
are approving; the entry stamps `performed_by` with the real student while
`user_id` stays the persona, which is the attribution point from Week 8.

**plan_template is documentation.** Execution derives from `prompt_md` via
the workflow blueprint, so if you edit a workflow, edit the prompt. The
blueprint cache is keyed on a hash of the prompt and invalidates itself.

**Care note.** The personas describe working patterns and incentives, not
psychological states. Resistance is treated throughout as information, not as
a defect in the person. If real student experience of overwork surfaces in
discussion, it belongs with UNSW support services rather than with the case
study.
