# Ostrel AI — Instructor Guide

**Kendry & Slate case study · Legal project management · UNSW T1 2027**
*Instructor only. Do not upload to a folder that students can see.*

---

## 1. What this is

This is a term-long case study on the K&S platform (Rose plus the Kendry & Slate firm system), separate from NexaCare / Whitegum. **Ostrel AI Pty Ltd**, a Sydney start-up, flips into a Delaware parent so that Horizon Peak Ventures can lead a US$12M Series A. K&S is **Australian counsel to the company**, alongside US counsel (Vanguard) and investor counsel (Sterling & Vance).

It follows the LAWS3850 topic sequence: W1 scoping · W2 teams/communication · W3 process & design thinking · W4 data/AI · W5 recap · W7 right-sourcing · W8 ethics/CX/EX · W9 change · W10 assessment. Each week has **one folder, one student guide and about five activities** filling one hour.

The nine source documents you supplied are used **verbatim**. Each one has a short "document received" header saying which US firm sent it and when. They come into the case as US-template documents that K&S must test, and their internal inconsistencies are the teaching material for Weeks 1, 4 and 7 (answer key in §6).

## 2. Assets

| Asset | Where |
|---|---|
| Source documents (md + docx) | `docs/teaching/ostrel-ai/<case-file \| weekN-library>/` |
| Student guides | `docs/teaching/ostrel-ai/student-guides/OS_Student_Guide_WeekN.docx` |
| Seed SQL | `docs/teaching/ostrel-ai/seed/` |
| Upload script | `backend/scripts/upload_ostrel_library.ts` |

**In Rose (owner pdombkins@gmail.com):**

- **10 Library folders**, all named `Ostrel — …`: Case file plus Weeks 1–5 and 7–10.
- **15 workflows**, titled `… (OS W#)`.
- **3 playbooks**: *Series A term sheet — founder side (OS)*, *IP assignment — Australian contributors (OS)*, *Right-sourcing & quality gates — start-up practice (OS)*.
- **6 clauses**, tagged `ostrel`.

**In the K&S firm system:**

- Client **Ostrel AI Pty Ltd**.
- Matter **Ostrel AI — Delaware Flip & Series A**, id `af000000-0000-4000-8000-000000000001`, with `shared_teaching = true` (append-only for students).
- 37 planned tasks (167.5 estimated hours, worth A$71,500 at charge-out rates) and 14 calendar events.
- 5 unplanned "scope-creep" tasks and 175 time entries, both released week by week.
- Creating the matter auto-created the Rose project **Ostrel AI — Delaware Flip & Series A**.

| Week | Workflows |
|---|---|
| 1 | Scope the Australian-counsel retainer (OS W1) · Fee estimate behind the cap (OS W1) |
| 2 | Term sheet triage against the playbook (OS W2) · Founder briefing — persona-tuned (OS W2) |
| 3 | Map and diagnose the closing process — SIPOC + waste (OS W3) · Redesign the founder diligence experience (OS W3) |
| 4 | Cap table reconciliation (OS W4) · Cross-document consistency review (OS W4) *(tabular)* |
| 5 | none (recap) |
| 7 | Right-sourcing the diligence remediation (OS W7) · Australian IP chain-of-title check (OS W7) |
| 8 | Ethics triage — who is the client? (OS W8) *(tabular)* · Client and team experience review (OS W8) |
| 9 | Venture Desk — the evidence (OS W9) · Venture Desk — change impact assessment (OS W9) *(tabular)* |
| 10 | Matter close-out & lessons pack (OS W10) |

## 3. Term calendar (UNSW T1 2027)

| Week | Monday | Matter event |
|---|---|---|
| 1 | 15 Feb | Engagement. Intake call Tue 16 Feb, 8:00 am AEDT. (Mon 15 Feb is Presidents' Day in the US.) |
| 2 | 22 Feb | Term sheet arrives 7:40 am. Expires **5 pm PT Mon 1 Mar = 12:00 noon AEDT Tue 2 Mar**. |
| 3 | 1 Mar | Term sheet signed; 30-day exclusivity starts. |
| 4 | 8 Mar | Financing drafts arrive. US clocks change **Sun 14 Mar**. |
| 5 | 15 Mar | Flip completes Fri 19 Mar. |
| 6 | 22 Mar | Flexibility week. Findings arrive Thu 25 Mar 6:10 am AEDT. **Good Friday is 26 Mar.** |
| 7 | 29 Mar | **Easter Monday (NSW public holiday)**: check whether a Monday class runs. Exclusivity ends **5 pm PDT Wed 31 Mar = 11:00 am AEDT Thu 1 Apr**. |
| 8 | 5 Apr | Sydney clocks change **Sun 4 Apr**. Closing call Thu 8 Apr, 10:00 PDT = **Fri 9 Apr, 3:00 am AEST**. |
| 9 | 12 Apr | ASIC change-to-members deadline Fri 16 Apr (28 days from 19 Mar). Marcus's US election window ends 18 Apr. |
| 10 | 19 Apr | **Short close-out class, then group presentations.** Commence Week 10 at the start of class to push the final data release (see §time), then run the four timed close-out activities in the student guide (reconcile to the cap · late/outstanding · assemble the pack · clear the inbox) before groups present. |

Week 1 Monday is taken from UNSW's published T1 2027 start date of 15 February. **Confirm against the official academic calendar** before term. If the dates move, the release script is anchored to `date '2027-02-15'` in one place.

## 4. Setting up

### 4.1 Already done (Dec 2026)

Content SQL and the K&S matter are installed. The release script has been run for **Week 1**, which links only the case-file and Week 1 folders and releases no time entries.

### 4.2 Each week: one switch

At the start of class, go to **Admin → Simulation — case-study email** and switch that week to **Commence**. That is the whole weekly step. It does, in order:

1. **Releases the week** for every group's project on the matter:
   - links that week's Library folder;
   - releases the time entries dated before that Monday;
   - creates the scope-creep tasks once they have "happened";
   - sets each task's status to what it was on that Monday.
2. **Sends the week's emails** to every group's mailbox, staggered over about 40 minutes. Follow-ups and in-character replies then run by themselves.

If the release fails, no emails are sent and the Admin page shows the error. Commencing again is harmless: the release is idempotent and forward-only, and no email is ever sent twice.

**Paused** holds emails not yet delivered. It does not take documents back.
**Reset** deletes the week's emails, including the groups' replies, so the week can be re-run. Released documents, tasks and time stay released.

There is no switch for Week 6 (the flexibility week). Week 7's Commence releases everything up to Week 7. See `docs/teaching/sim-mail/README.md` for what each email is testing. The release logic is the database function `ostrel_release_week(week)`. `seed/ostrel_release_week.sql` is kept only as a manual fallback.

### 4.3 When the cohort exists

Run `seed/ostrel_cohort_setup.sql` after setting the group-name prefix. It does three things:

1. maps each group to the matter (`ks.matter_groups`), which provisions K&S access;
2. creates one Rose project per group, pinned with `group_id`;
3. shares all 15 `(OS …)` workflows with every group member (read-only).

**Re-run the current week's release afterwards** so the new projects receive the folder links.

### 4.4 Caveat: content visibility crosses cohorts

Under `listTeachingOwnerIds()`, any member of **any** group you created can read **all** your unfiled playbooks, clauses and knowledge base. LAWS3850 students will therefore see the three `(OS)` playbooks, and Ostrel students will see the NexaCare ones. Workflows and Library folders do not leak, because they are shared by email and project link. If the cohorts run at the same time and this matters, the fix is a code change: scope `teachingContent.ts` by group, or by a tag on playbooks and clauses.

## 5. What the K&S data shows (for checking student answers)

Time is recorded at charge-out rates. Cap A$95,000; 80% = A$76,000.

| Week (entry dates) | Hours | Value | Cumulative | % of cap | Share of hours as "adjustment" |
|---|---|---|---|---|---|
| 1 | 29.7 | 18,020 | 18,020 | 19.0% | 0% |
| 2 | 26.0 | 13,880 | 31,900 | 33.6% | 0% |
| 3 | 20.2 | 7,980 | 39,880 | 42.0% | 0% |
| 4 | 58.6 | 21,065 | 60,945 | 64.2% | 69% |
| 5 | 3.0 | 680 | 61,625 | 64.9% | 0% |
| 6 | 12.4 | 3,490 | 65,115 | 68.5% | 63% |
| 7 | 64.9 | 25,260 | 90,375 | **95.1%** (80% crossed) | 78% |
| 8 | 55.3 | 25,740 | 116,115 | **122.2%** (cap crossed) | 88% |
| 9 | 3.0 | 900 | 117,015 | 123.2% | 10% |
| 10 | 7.0 | 3,000 | *(never released)* | — | — |

- **What students see at the Week 10 release:** 164 entries, **273.1 hours** recorded against 167.5 estimated, worth **A$117,015 (123.2% of cap)**. Entries dated in Week 10 itself are in the script but are never released, because no Week 11 runs. Verified by a rolled-back dry run, Dec 2026.
- About half of all hours are later "catch-up" adjustments.
- **Hidden time:** ten 0.1-hour weekend "Call with Austin" entries (task *Out-of-hours calls with Austin*) stand for roughly 2-hour calls. Aisha's *US sections of disclosure schedules* show 6 hours recorded against about 12 worked (scenario 6). The ledger is therefore a **floor**.
- **Late tasks:**
  - SAFE termination deed: due W4, done W7.
  - Moral rights consents: due W7, done W8.
  - ASIC change to members: due Fri 16 Apr, done in W10, which is **late**, as on Kestrel.
  - Post-closing report: due W9, done W10.
- **Unplanned tasks (estimate 0):**
  - US disclosure sections (Vanguard request);
  - IRA comments (Elena request);
  - explanatory note to engineers;
  - Marcus personal-questions call (an ethics marker);
  - out-of-hours calls.

> **Watch out:** when the matter is released to Week N, students see entries dated **before** that Monday. In Week 7, therefore, recorded value is **68.5%**: the 80% line is crossed *during* Week 7, not before it. The Week 7 guide asks "has it been crossed? when?". The right answer is "not yet, and the forecast says this week", which means notice is due **now**.

## 6. Answer key: errors and tensions seeded in the documents

### Week 1: Vanguard's plan assumes a company that does not exist (OS05)

- Founder stock, 83(b) elections, PIIAs and the 409A "in Months 1–3" describe a Delaware-native company. Ostrel's founder shares were issued by a **Pty Ltd**. The US election matters only for **Marcus** (a US citizen), and only when he receives restricted Delaware shares in the flip (19 Mar → deadline 18 Apr).
- The RACI has no K&S, no tax advisers and no Australian workstream. Task 1.2 has two **R**s and makes the CTO responsible for a filing.
- The plan says SAFEs were "Post-Money SAFEs" of the Delaware company. They were Australian-form SAFEs of the Pty Ltd, which must be terminated and replaced (flip step 6).
- **Fee:** the estimate behind the cap is A$71,500 (75% of the cap) with no contingency. Kestrel ran 38% over its quote, which is the reference class. The cap was quoted before any estimate, which is anchoring.

### Week 2: the initial term sheet (OS_W2_Initial…)

- **RED:**
  - 2x participating preferred;
  - 15% pool in the pre-money;
  - investor majority board (2 + investor-selected independent);
  - operational vetoes over budget and C-suite;
  - drag without Common approval;
  - founder re-vesting with no acceleration;
  - uncapped personal founder warranties;
  - 45-day no-shop with no re-trade out;
  - fees payable whether or not the deal closes;
  - Reorganisation in the investor's **sole discretion**;
  - mandatory assignment of **all** IP (conflicts with the tax advice).
- **AMBER:**
  - redemption after 5 years;
  - 2x super pro-rata;
  - debt veto at US$500k;
  - 15-day monthly reporting;
  - source-code review;
  - 24-month worldwide non-compete for a NSW employee (route to employment law).
- **GREEN:**
  - broad-based weighted-average anti-dilution;
  - non-cumulative dividends;
  - no pay-to-play.
- **Missing:** no disclaimer of a duty to negotiate in good faith.
- **Expiry:** 5 pm PST (UTC−8) Mon 1 Mar = 01:00 UTC Tue 2 Mar = **12:00 noon AEDT Tue 2 Mar**. Sarah's "your Tuesday evening = our Tuesday morning" is wrong: 6 pm AEDT Tue is **1 am CST Tue** in Austin. Elena's Wed 9:00 AEDT call is **Tue 4:00 pm CST** for Marcus.
- **Ray Delgado is not the client.** The cap table was prepared for the company. Sharing it, or K&S's notes, needs the company's instructions (confidentiality), and Lone Star's interests can diverge from the company's.

### Week 3

- Kestrel step durations sum to 98 days against 74 elapsed because steps overlap.
- Touch time is 85.5 hours. At 8 hours a day that is about 10.7 working days out of 74 calendar days, a process-cycle efficiency of roughly 14% (or about 20% against working days only). Students must state their assumption.
- **Waiting:** steps 2, 3, 5, 7, 8, 11. **Defects / rework:** 3, 4, 8, 11. **Skills:** step 9.
- Critical path on Ostrel: the **IP chain of title** (Jun Park, pre-incorporation code).

### Week 4: cap table and documents

| # | Seeded issue | Answer |
|---|---|---|
| 1 | "16.67% × (1 − 20%)" | Equals **13.33%**, not 12.75%. The cap table's own arithmetic does not reconcile. |
| 2 | SAFE conversion | Under a standard post-money SAFE, the round's pool top-up is generally **excluded** from Company Capitalization (see the workflow's [verify]). If the pre-round unissued pool was zero (1,000,000 options all granted): SAFE = (9,000,000 + S)/6, so **S = 1,800,000** at about **US$1.3889**. With US$48M pre-money, 20% new money and an 11% post-money pool: post-money FD = 10.8M / 0.69 = **15,652,174**; price ≈ **US$3.8333**; Series A ≈ **3,130,435**; pool ≈ **1,721,739**; SAFE ≈ **11.5%** post. |
| 3 | Missing input | **No document states the pre-round unissued pool.** The answer turns on it, so a good answer says so and asks Vanguard. |
| 4 | Knock-on | Charter authorised Series A-1 (2,040,000) and Series A (3,200,000), both OIPs, the 266,667 Major Investor threshold and the 1,310,000 protective-provision threshold all derive from the cap table. |
| 5 | Who approves protective provisions | The negotiated TS says "majority of Series A Preferred": Horizon has 2,266,667 / 3,200,000 = **70.8%** and controls alone. The charter's "Requisite Holders" means all Preferred as-converted (5,240,000): Horizon **43.3%**; Lone Star (2,040,000 A-1 + 533,333 A) **49.1%**; angels (400,000) **7.6%**. Lone Star plus the angels outvote Horizon. The charter has **moved control** from what was signed. |
| 6 | Drag-along | Negotiated: majority Series A. Full Memorandum: Requisite Holders. Inconsistent. |
| 7 | Mandatory conversion | The charter adds a **US$11.25/share** minimum price and a listing condition that are absent from both term sheets. The negotiated TS lets "majority of Series A" force conversion; the charter uses Requisite Holders. |
| 8 | Founder acceleration | Negotiated: termination without Cause only. Full Memorandum adds resignation for **Good Reason**. |
| 9 | Binding clauses | Negotiated lists three (no Governing Law); full lists four. Neither has a good-faith disclaimer (SIGA). |
| 10 | Checklists | "Stockholder approvals (Common + SAFE holders)": SAFE holders are not stockholders. |

**The research note (OS_W4_Research_Note…):**

- *Harbour Capital Partners Pty Ltd v Delwyn Software Pty Ltd* [2022] NSWSC 2381 is **invented**. Confirm on the Verify page before class.
- *Halpin v Riverstone* is mischaracterised. It concerned drag-along rights not exercised before a merger and the stockholders' appraisal rights. It did not hold that drag-alongs in term sheets are "always unenforceable".
- "Australian courts follow SIGA" overstates. *United Group Rail* is real and roughly described. *Coal Cliff* held that the agreement before it was **not** enforceable; the remark that some might be was obiter.
- The contingency-fee statement is wrong. The Uniform Law prohibits fees calculated as a percentage of the amount recovered (s 183) [verify]. Uplift fees are restricted.
- The recommendation comes too late: the disclaimer belongs in the term sheet, which is already signed.

### Week 7

- 80%: see the warning in §5.
- **Moral rights:** these cannot be waived under Australian law; written consent can be given (Copyright Act Part IX) [verify]. The US form's waiver clause must be replaced.
- **Jun Park:** a contractor paid by Marcus personally. Absent writing, Jun probably still owns his contribution, and Marcus owns his own. An assignment requires signed writing (s 196(3)) [verify].
- **Documented cause (W5).** David O'Connell's Week-5 email *"Before you pull the fee report — you should know"* (cc Iyer) is the inbox cause: fortnightly reports stopped after Week 1, time written up in month-end batches, instinct to "square it at close". It makes the ledger pattern (half the value in late adjustments; cap crossed before anyone reported) traceable to a decision, and sets up the costs-disclosure / notify-at-80% ethics point.
- **Vanguard's request for the US disclosure schedules:** outside scope (engagement letter §3). Decline, or vary in writing.
- **Easter:** Mon 29 Mar is a holiday in NSW and a business day in the US. Remediation plan was due COB Fri 26 Mar Pacific (Good Friday in Sydney).
- **Firm reports.** Activity 1 now uses K&S OS → Reports: *Leverage & outsourcing* (Recorded) for value against the cap, *Resources* for who carried the matter. Activities 3 and 5 use the outsourcing what-if.
- **Clearpath economics.** At A$110/h plus 15% supervision at senior-associate cost (A$390/h), outsourced work costs the firm about A$168.50/h: more than Mia (A$130/h cost), less than Aisha or Tom (A$195/h). Signature collection moved off Mia saves nothing; extraction moved off a junior associate saves about A$26.50/h. Students must use *Remaining* hours: work already done saves nothing.
- **Who keeps the saving.** The fee is capped at A$95,000 and the matter is already over-running, so a saving only reduces K&S's write-off. There is nothing to pass through. Section 8 of the engagement letter (added Dec 2026) still requires Elena's prior written consent and bars source-code access. Elena's brief makes her ask "does this make it cheaper for us?"; a good email answers plainly. If the email reveals the 80% line was crossed without notice, she reacts to that, which is the Week 8 complaint arriving early.

### Week 8: the six scenarios

| # | Core issue | Rules (all marked [verify]) | Expected action |
|---|---|---|---|
| 1 | Backdating | Honesty/integrity r 4.1.2; dishonest conduct r 5; not misleading others r 34 | Date the document when it is signed. Record the Aug 2025 email as a recital (see the clause template). Tell Elena why. |
| 2 | Non-client investor asks for information and an "off the record" view | Confidentiality r 9 | Decline without the company's instructions. Refer Ray to Elena or his own counsel. Tell Elena. |
| 3 | Founder seeks personal advice; a known US tax deadline | Not K&S's client; competence and scope; r 4 | Do not advise. Tell Marcus to get his own US tax and employment advice now. Name the deadline as a fact. Raise it with David and Vanguard. Tom should not answer alone at 1:40 am. |
| 4 | Deferred fee influencing advice on closing | Own-interest conflict r 12; best interests r 4.1.1 | Give Elena the advice on the AGPL risk without regard to the fee. Disclose the fee interest. The closing decision is hers. |
| 5 | Panel offer from the opposing investor plus pressure on IP structure | Own-interest conflict r 12 | Disclose to Elena. Do not let the panel offer shape the IP advice. Any future work for Horizon needs a separate conflicts check. |
| 6 | Under-recording and wellbeing | Costs disclosure update (LPUL s 175) [verify]; accurate reporting; supervision | Record actual time and write off openly. Send the overdue fortnightly report and 80% notice. Address workload. Make it safe to tell the truth. |

### Week 9

- 80% was crossed during W7 and 100% during W8.
- Closing at 122% of cap; 123% as at the Week 10 release.
- About half of all hours were recorded as later adjustments.
- Five unplanned tasks were done for an estimate of 0.
- Re-pricing at A$85k still loses money unless templates, Clearpath and declining out-of-scope work remove roughly A$35k of value.

Students should say the ledger is a floor, which means it helps Bentley's argument more than Priya's, while the client quote helps Priya's.

## 7. Facilitation notes

- **Who the client is** recurs every week (Weeks 1, 2, 8). Hold the line that K&S acts for the company.
- **Release discipline.** Do not link a week's folder early: Week 4 and Week 7 lose their surprise if students can see the documents in advance.
- **Week 4 activity 4** needs the Verify page. Check before class that *Harbour Capital* fails verification and the real cases resolve.
- **Easter Monday (W7):** if the Monday class does not run, move it or run Week 7 asynchronously. The release script still needs running for that week.
- The **tabular** workflows (W4, W8, W9) need each document uploaded as a separate Library file. They already are.
