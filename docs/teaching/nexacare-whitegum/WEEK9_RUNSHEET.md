# LAWS3850 Week 9 — run sheet

Transformation and change management · NexaCare/Whitegum · Kendry & Slate
**Runs Monday 12 April 2027 (Week 9, T1 2027).**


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

The matter is **live and released week by week** (each NexaCare week's tasks,
assignments, time and documents appear when that week is commenced in Admin →
Simulation): each week its tasks, assignments and time entries appear as they would
in a real system. The discrepancy is not dumped on day one — it accumulates,
and no one flags it until Week 9. End-state figures (fully released, i.e. from
Week 8 on):

- NexaCare: **49 tasks, 0 completed, all 49 past their due date** by Week 9
- **650 estimated hours** in the task plan against **~334 hours recorded** —
  roughly half the planned effort is missing from the ledger
- The gap has **two distinct causes**, both findable in the data:
  1. **One fee earner stopped.** Aisha Rahman (junior associate) records
     through Weeks 1–2 (~50 h) and then **nothing** — her cumulative line is
     flat from Week 2 while she is still assigned 244 h of work. Too busy, and
     no one chased her.
  2. **The whole team under-records.** Everyone else sits at ~**70%** of their
     assigned effort (Chen 127/182, Rossi 118/168, Bentley 39/56). That is not
     forgetfulness — it was done **on the partner's instruction, to keep
     "breathing room" under the fixed fee**. That instruction is on
     the record from the start — Bentley's Week-1 welcome ("time recording is
     for us… keep some headroom… don't just book it") — and restated in his
     Week-8 email *"Time on the file — keep it sensible"*, which is why the
     ~70% pattern runs from Week 1. Rahman's Week-8 private note admits she
     stopped recording after the MediTrax fortnight (≈ Week 2), which is her
     flatline. Both halves of the gap are documented. This is the
     professional-conduct heart of the week.
- Recorded-vs-planned by week (cumulative): W1 41/58 · W2 131/187 · W3 143/244
  · W4 163/279 · W5 242/447 · W7 281/546 · **W8–9 334/650**. Rahman's line
  freezes at ~50 h from Week 2.

The matter is genuinely worked and genuinely mis-recorded — nothing is staged;
the data is generated from the real assignments. **Do not hand students these
figures** — Workflow 1 makes them find the gap, and the skill is defending the
case for change when the partner pushes back.

### Anchoring — read before re-dating anything

Every K&S matter is anchored to the same in-narrative crisis day as the Rose
matter tracker: **Mon 8 Sep 2025 (original) → Mon 22 Feb 2027 (T1 2027, Week 2)**,
a shift of exactly 76 weeks, so every weekday survives (timestamps were
re-anchored in Sydney local time, so clock times hold across the April DST
change). That single shift is what makes the firm's book of work read as
*current* during term:

| Matter | Runs | During T1 2027 |
|---|---|---|
| Group B — Barangaroo West Tower | 15 Nov – 20 Dec 2026 | recently closed out |
| Group C — Meridian Property | 15 Dec 2026 – 22 Jan 2027 | recently closed out |
| Group A — CloudTech | 15 Oct 2026 – 22 Feb 2027 | wrapping up in W2 |
| Group D — Australian Mining | 15 Jan – 1 Mar 2027 | live, closing W3 |
| Group E — Global Logistics | 15 Feb – 1 Apr 2027 | live across W1–W7 |
| **NexaCare — Whitegum** | **15 Feb – 9 Apr 2027** | **live, failing, W1–W8** |
| Group F — TechFlow | 17 Mar – 1 May 2027 | live from W5, runs past term |
| Ostrel AI — Delaware Flip & Series A | 15 Feb – 21 Apr 2027 | the other case study's cohort |

Five matters are live while the course runs, which is the point: NexaCare's
failure only reads as failure against colleagues who are delivering. To re-anchor
for a future term, shift **every** date column by a whole number of weeks —
`matters.start_date/end_date`, `tasks.due_date/completed_at/commencement_date`,
`time_entries.date`, `calendar_events.start_time/end_time`. Shift the tasks
first and then check `matters.start_date/end_date`: the task triggers reset the
matter dates, so adding the shift to the matter as well moves it twice.
`matter_time_ledger` is a **view** over
`time_entries`, so do not try to update it; and note that triggers on `tasks` and
`time_entries` recompute matter dates and `actual_hours` after the shift.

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
  A ledger where one timekeeper flatlines mid-matter and everyone else sits at ~70% raises questions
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
