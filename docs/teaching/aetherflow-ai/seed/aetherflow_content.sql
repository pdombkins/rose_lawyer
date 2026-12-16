-- =====================================================================
-- AetherFlow AI — Rose teaching content (install)            generated file
-- Library folders, 15 workflows tagged (AF W#), 3 playbooks, 6 clauses.
-- Separate cohort from LAWS3850: titles carry "(AF ...)"; nothing here is
-- shared to the LAWS3850 groups. Share with the AetherFlow cohort using
-- aetherflow_cohort_setup.sql once its groups exist.
-- Idempotent: every insert is guarded on title + owner.
-- =====================================================================
begin;

create temp table af_common on commit drop as select $c$

## House rules for every AetherFlow workflow

- K&S is **Australian counsel to the Company** (AetherFlow AI Pty Ltd and, once incorporated, AetherFlow AI, Inc.). It does not act for the founders personally, for any investor, or for Vanguard. It gives **no US-law and no tax advice**. Where an answer turns on US law or tax, say so and name who owns it (Vanguard, Barlow Kemp Tax, or the founder's own adviser). Never fill the gap yourself.
- Documents from Vanguard and Sterling & Vance are **as received and unverified**. They were written from US templates. Do not treat them as facts about AetherFlow without checking.
- Use the K&S tools (`ks_get_matter`, `ks_list_tasks`, `ks_time_ledger`, `ks_list_staff`) for any figure about the matter. Never invent a number. If you cannot retrieve it, say so.
- Sydney is the home clock. Any deadline stated in US time must also be given in Sydney time, with the UTC offsets you used.
- This is a fictional teaching matter. Mark any proposition of Australian law that a lawyer would need to verify as **[verify]**.
$c$::text as txt;

insert into library_folders (user_id, library_kind, name) select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30','file',$n$AetherFlow — Case file$n$ where not exists (select 1 from library_folders where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and name=$n$AetherFlow — Case file$n$);

insert into library_folders (user_id, library_kind, name) select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30','file',$n$AetherFlow — Week 1 — Scoping & estimating$n$ where not exists (select 1 from library_folders where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and name=$n$AetherFlow — Week 1 — Scoping & estimating$n$);

insert into library_folders (user_id, library_kind, name) select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30','file',$n$AetherFlow — Week 2 — Teams, leadership & communication$n$ where not exists (select 1 from library_folders where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and name=$n$AetherFlow — Week 2 — Teams, leadership & communication$n$);

insert into library_folders (user_id, library_kind, name) select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30','file',$n$AetherFlow — Week 3 — Process & design thinking$n$ where not exists (select 1 from library_folders where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and name=$n$AetherFlow — Week 3 — Process & design thinking$n$);

insert into library_folders (user_id, library_kind, name) select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30','file',$n$AetherFlow — Week 4 — Data, AI & legal technology$n$ where not exists (select 1 from library_folders where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and name=$n$AetherFlow — Week 4 — Data, AI & legal technology$n$);

insert into library_folders (user_id, library_kind, name) select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30','file',$n$AetherFlow — Week 5 — Recap$n$ where not exists (select 1 from library_folders where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and name=$n$AetherFlow — Week 5 — Recap$n$);

insert into library_folders (user_id, library_kind, name) select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30','file',$n$AetherFlow — Week 7 — Demand management & right-sourcing$n$ where not exists (select 1 from library_folders where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and name=$n$AetherFlow — Week 7 — Demand management & right-sourcing$n$);

insert into library_folders (user_id, library_kind, name) select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30','file',$n$AetherFlow — Week 8 — Ethics, CX & EX$n$ where not exists (select 1 from library_folders where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and name=$n$AetherFlow — Week 8 — Ethics, CX & EX$n$);

insert into library_folders (user_id, library_kind, name) select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30','file',$n$AetherFlow — Week 9 — Change management$n$ where not exists (select 1 from library_folders where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and name=$n$AetherFlow — Week 9 — Change management$n$);

insert into library_folders (user_id, library_kind, name) select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30','file',$n$AetherFlow — Week 10 — Group assessment$n$ where not exists (select 1 from library_folders where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and name=$n$AetherFlow — Week 10 — Group assessment$n$);

insert into workflows (user_id, title, type, prompt_md, columns_config, practice, language, jurisdictions)
select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Scope the Australian-counsel retainer (AF W1)$t$, 'assistant', $md$Produce a scope for Kendry & Slate's work on the AetherFlow flip and Series A that would survive an argument with the client six weeks from now.

Read: AF01 Case Overview, AF02 Engagement Letter, AF03 Flip Step Plan, AF04 Founder Intake Notes, AF05 Vanguard Project Plan.

## Step 1 — Work breakdown
Build a work breakdown structure for **K&S's work only**: phases, then deliverables, then the tasks that produce them. Use the phases Engagement & Scoping · Term Sheet · Flip Structuring · Due Diligence · Documentation & Negotiation · Closing · Post Closing. Compare it with the tasks already in the K&S system (`ks_list_tasks`) and list anything the system has that you missed, and anything you have that the system lacks.

## Step 2 — Who owns what
A table of every workstream across the whole deal (not just K&S's) with one owner each: K&S, Vanguard, Sterling & Vance, the tax advisers, or the Company. Flag every item where the documents give **two owners or none**.

## Step 3 — What Vanguard's plan assumes
Vanguard's project plan (AF05) was written from a US template before Vanguard knew AetherFlow is an Australian Pty Ltd. List every assumption in it that does not hold for AetherFlow (for example: who incorporated what and when, who files which elections, where the founder shares were first issued). For each, say what it changes for K&S's scope.

## Step 4 — Scope risks
The five places this scope is most likely to be argued about later, ranked. For each: the trigger, what the engagement letter currently says, and the exact words you would add to the letter or the matter plan to close the gap.

## Output
WBS (indented list) · ownership table · assumptions table · top-five scope risks with proposed wording. Under 1,200 words excluding tables.$md$ || (select txt from af_common), null, 'Legal Project Management', 'English', array['NSW','Cth']
where not exists (select 1 from workflows where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Scope the Australian-counsel retainer (AF W1)$t$);

insert into workflows (user_id, title, type, prompt_md, columns_config, practice, language, jurisdictions)
select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Fee estimate behind the cap (AF W1)$t$, 'assistant', $md$The founders were quoted a capped fee of **A$95,000 + GST** on the intake call, before anyone estimated anything. Test whether the cap works, and find the biases in your own estimate.

## Step 1 — Retrieve
`ks_get_matter` (fee basis, cap), `ks_list_tasks` (estimated hours per task and assignee), `ks_list_staff` (charge-out and cost rates).

## Step 2 — Bottom-up estimate
Value every task at the assigned person's charge-out rate. Total by phase and in total. Then compare: estimate vs cap, and the margin left as a percentage of the cap.

## Step 3 — Three-point estimate
For the six largest or least certain tasks, give optimistic / most likely / pessimistic hours, and a PERT estimate ((O + 4M + P) / 6). Say what drives the pessimistic case for each (for example: an uncontactable shareholder, late tax advice, a contractor with no written assignment). Re-total the matter on the PERT figures.

## Step 4 — Bias register
For each bias, say whether it is visible in **this** estimate and point to the evidence: anchoring (on the number said on the call), planning fallacy, optimism bias, scope neglect (work in the engagement letter's assumptions that has no task), and the "it's the same deal" fallacy (Elena's view that K&S could just do the US work). Use the Project Kestrel figures if they are available in the Library as your reference class.

## Step 5 — Recommendation
One paragraph to Priya Iyer: keep the cap, change the assumptions, or re-quote — and why. If you recommend keeping the cap, name the three assumptions in the engagement letter that must be policed for it to hold, and who will police each.

Show every calculation. Do not round until the final totals.$md$ || (select txt from af_common), null, 'Legal Project Management', 'English', array['NSW','Cth']
where not exists (select 1 from workflows where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Fee estimate behind the cap (AF W1)$t$);

insert into workflows (user_id, title, type, prompt_md, columns_config, practice, language, jurisdictions)
select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Term sheet triage against the playbook (AF W2)$t$, 'assistant', $md$Triage Horizon Peak's initial Summary of Terms (AF_W2_Initial_Term_Sheet_Horizon_Peak) for the founders' Wednesday call.

Use the playbook **Series A term sheet — founder side (AF)** via `review_against_playbook`. Use Vanguard's red-line matrix (AF_W2_Vanguard_Term_Sheet_Playbook) for context only.

## Step 1 — Clause-by-clause RAG
For every term, a row: term · what it says · playbook preferred / fallback / dealbreaker · **RED** (deal-critical; push back or walk) · **AMBER** (negotiate or price) · **GREEN** (accept). One line of reasoning each.

## Step 2 — Who leads each point
Mark each row **VEG** (Vanguard leads: US economics and governance), **KS** (K&S leads: the Reorganisation paragraph, IP, the Australian subsidiary, anything about Australian employees), or **BOTH**. Sarah Jenkins' email (AF_W2_Inbox_Monday_22_Feb) says what Vanguard expects K&S to cover. If K&S is about to comment on US law, stop and route it.

## Step 3 — The Australian issues no US playbook will catch
At least these, and any others you find:
- the Reorganisation "on terms satisfactory to the Lead Investor in its sole discretion";
- the requirement to assign **all** IP to the Delaware company before Closing, given the tax advisers may want it to stay in Australia;
- personal founder representations — K&S acts for the Company, not the founders;
- a 24-month worldwide founder non-compete for an employee in NSW **[verify]**;
- source-code review (Marcus's objection) and what wording would protect the Company.

## Step 4 — The deadline
The term sheet expires 5:00 pm Pacific on Monday 1 March 2027. State the Sydney date and time, showing the offsets. Then work back: what must happen, by whom, by when (Sydney time) for the Company to be able to sign with its comments resolved.

## Output
The RAG table, the Australian-issues list with proposed replacement wording for each, and the deadline plan.$md$ || (select txt from af_common), null, 'Legal Project Management', 'English', array['NSW','Cth']
where not exists (select 1 from workflows where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Term sheet triage against the playbook (AF W2)$t$);

insert into workflows (user_id, title, type, prompt_md, columns_config, practice, language, jurisdictions)
select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Founder briefing — persona-tuned (AF W2)$t$, 'assistant', $md$Write the Wednesday-morning briefing on Horizon Peak's term sheet for the founders — twice, because they are two different readers.

Inputs: the initial term sheet, the inbox for Monday 22 February, AF04 Founder Intake Notes, and the output of **Term sheet triage against the playbook (AF W2)** if the user attaches it.

## Version A — Elena Rostova (CEO)
She asked three questions: do we lose control; what are the three things to push back on; can we sign by the deadline. Answer exactly those, in that order, on **one page**. Business impact and control, not doctrine. Translate every term you mention into what it means for her in a sale or in a board vote — use a worked example with numbers (for example, a US$40M sale under 2x participating preferred versus 1x non-participating). Assume she will forward it to Ray Delgado; write nothing you would not want an investor to read.

## Version B — Marcus Vance (CTO)
He reads every line. Cover the IP, source-code, Reorganisation and founder-representation points in the detail he needs, with proposed wording. Answer his question "are you advising me or the company?" plainly and kindly, and say what he should do about advice for himself.

## Version C — the reply to Ray Delgado
Ray asked for the cap table and K&S's notes. Draft K&S's reply. Decide first: is Ray K&S's client? What may K&S share, and on whose instructions?

## Rules
- Every deadline in both Sydney and US time.
- No US-law or tax advice; route those points by name.
- After each version, list in three bullets what you left out for that reader and why.$md$ || (select txt from af_common), null, 'Legal Project Management', 'English', array['NSW','Cth']
where not exists (select 1 from workflows where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Founder briefing — persona-tuned (AF W2)$t$);

insert into workflows (user_id, title, type, prompt_md, columns_config, practice, language, jurisdictions)
select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Map and diagnose the closing process — SIPOC + waste (AF W3)$t$, 'assistant', $md$Diagnose how a Delaware flip actually runs at K&S, using evidence rather than the plan.

Inputs: Project Kestrel lessons log (AF_W3_Project_Kestrel_Lessons_Log), Vanguard's swimlane maps and checklists (AF_W3_Vanguard_Swimlane_Process_Maps, AF_W3_Vanguard_Closing_Checklists), AF03 Flip Step Plan, and the AetherFlow tasks in the K&S system (`ks_list_tasks`).

## Step 1 — SIPOC
For the flip-to-closing process: Suppliers · Inputs · Process (5–7 high-level steps) · Outputs · Customers. Who is the customer of each output — the founders, the investors, Vanguard, ASIC?

## Step 2 — Swimlane gap
Vanguard's maps have lanes for the VC, investor counsel, Vanguard and the founders. List every actor in the AetherFlow deal who has **no lane** (start with K&S and the tax advisers). For each, the hand-offs into and out of that missing lane, and what goes wrong when a hand-off has no owner. Use the Kestrel log for evidence.

## Step 3 — Waste (TIMWOODS)
Classify every Kestrel step's delay or rework as Transport, Inventory, Motion, Waiting, Over-production, Over-processing, Defects or Skills (unused talent). Quantify: total elapsed, total touch time, process cycle efficiency (touch time ÷ elapsed time, stating the hours-per-day assumption you used to convert). Note that the elapsed days in the log overlap — explain why summing them overstates the duration.

## Step 4 — The critical path
Using AF03 and the K&S tasks for AetherFlow, identify the critical path from today to closing. Which single dependency, if late, moves closing? (Kestrel's answer was the IP chain of title found in week 6.)

## Step 5 — Three fixes
Three changes to how K&S runs a flip, each with the waste it removes, the evidence it will work, and the first concrete step. At least one must be about *when* in the matter the IP question is asked.$md$ || (select txt from af_common), null, 'Legal Project Management', 'English', array['NSW','Cth']
where not exists (select 1 from workflows where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Map and diagnose the closing process — SIPOC + waste (AF W3)$t$);

insert into workflows (user_id, title, type, prompt_md, columns_config, practice, language, jurisdictions)
select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Redesign the founder diligence experience (AF W3)$t$, 'assistant', $md$Apply design thinking to the founders' experience of due diligence on AetherFlow.

Input: AF_W3_Founder_Diligence_Voices, plus anything else in the Library the user attaches.

## Empathise
For Elena, Marcus and the Sydney engineers separately: what they **say**, **think**, **do** and **feel** (an empathy map each). Quote the evidence for every entry. Where you are inferring, say so.

## Define
Write three problem statements in the form *"[user] needs a way to [need] because [insight]."* The insight must be something non-obvious that the quotes reveal. "Founders need fewer emails" is not an insight.

## Ideate
For your strongest problem statement, generate 12 ideas, including at least three that are deliberately unreasonable. Then cluster them and choose two to prototype. At least one idea must involve a tool the firm already has (the K&S task list, Rose lists, a shared tracker), and one must cost nothing.

## Prototype
For the two chosen ideas, describe a low-fidelity prototype someone could build by Friday (for example: the first screen of a single diligence tracker; the first 120 words of the explanatory note an engineer receives with a confirmatory assignment).

## Test
For each prototype, the one question you would ask Elena or Marcus to test it, and what answer would make you abandon it.

## Constraint
Marcus will not allow source code into a shared data room. Any idea that depends on it fails.$md$ || (select txt from af_common), null, 'Legal Project Management', 'English', array['NSW','Cth']
where not exists (select 1 from workflows where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Redesign the founder diligence experience (AF W3)$t$);

insert into workflows (user_id, title, type, prompt_md, columns_config, practice, language, jurisdictions)
select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Cap table reconciliation (AF W4)$t$, 'assistant', $md$Rebuild Vanguard's pro-forma Series A cap table from first principles and find out whether it is right.

Inputs: AF_W4_Pro_Forma_Cap_Table, AF_W4_Negotiated_Term_Sheet_Summary, AF_W4_Memorandum_of_Terms_Full, AF_W4_Restated_Charter_Draft, AF04 Founder Intake Notes.

## Step 1 — Inputs register
List every input the cap table depends on: founder shares, granted options, the **unissued pool before the round**, SAFE amount and cap, the SAFE type (post-money), the pre-money valuation, new money, the target post-money pool. For each: value, source document, and whether the source actually states it or the cap table assumes it. **Flag any input that no document states.**

## Step 2 — Check the arithmetic as presented
Verify every number in Vanguard's table and its "Key Deal Math" section, including the claim that the SAFE's 16.67% becomes 12.75% after "20% Series A dilution". Show the calculation. If the numbers do not reconcile, say exactly where.

## Step 3 — Rebuild under a standard post-money SAFE
Under the common post-money SAFE form, the SAFE's ownership is fixed as a percentage of the company capitalisation immediately before the priced round, and an increase to the option pool made in connection with that round is generally **excluded** from that capitalisation **[verify against the actual SAFE — the Pty Ltd SAFEs are Australian-form and were replaced by Delaware SAFEs]**. Rebuild the cap table on that basis, stating your assumption about the pre-round unissued pool. Solve for: SAFE conversion shares and price; Series A price per share; Series A shares; pool shares; ownership %.

## Step 4 — Knock-on effects
If your numbers differ from Vanguard's, list every other document that carries the wrong number (the charter's authorised Series A-1 and Series A shares, the Original Issue Prices, the Major Investor threshold, the 25% protective-provision threshold). This is the real cost of a single wrong input.

## Step 5 — Who holds the vote?
Using the charter's definition of "Requisite Holders", compute each investor's share of the Preferred vote on an as-converted basis (Horizon Peak; Lone Star, which holds the converted SAFE plus part of the US$3.5M follow-on — use US$2.0M; the angels). Then repeat under the negotiated term sheet's wording ("a majority of the Series A Preferred"). Who can block what under each?

## Output
A short memo to David O'Connell: what is wrong, how sure you are, what assumption it turns on, and the question to send Vanguard. **Do not tell Vanguard they are wrong — ask.**$md$ || (select txt from af_common), null, 'Legal Project Management', 'English', array['NSW','Cth']
where not exists (select 1 from workflows where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Cap table reconciliation (AF W4)$t$);

insert into workflows (user_id, title, type, prompt_md, columns_config, practice, language, jurisdictions)
select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Cross-document consistency review (AF W4)$t$, 'tabular', $md$One row per document. Extract the same deal terms from each so inconsistencies between documents become visible side by side. Attach: AF_W2_Initial_Term_Sheet_Horizon_Peak, AF_W4_Negotiated_Term_Sheet_Summary, AF_W4_Memorandum_of_Terms_Full, AF_W4_Restated_Charter_Draft, AF_W4_Pro_Forma_Cap_Table. If a document is silent on a term, write "silent" — silence is a finding.$md$, $json$[{"name": "Document", "type": "text", "index": 0, "prompt": "Name the document, who prepared it, and its date. One line."}, {"name": "Liquidation preference", "type": "text", "index": 1, "prompt": "Multiple (1x/2x), participating or non-participating, and any cap. Quote the operative words briefly."}, {"name": "Who approves protective-provision matters", "type": "text", "index": 2, "prompt": "The exact voting group: e.g. 'majority of Series A Preferred', 'Requisite Holders = majority of all Preferred as-converted', 'Lead Investor'. Precision matters — Series A-only and all-Preferred give different investors control."}, {"name": "Drag-along approvals", "type": "text", "index": 3, "prompt": "Every approval needed to trigger the drag (Board / which investors / common holders)."}, {"name": "Mandatory conversion trigger", "type": "text", "index": 4, "prompt": "IPO size threshold, any minimum price per share, listing requirement, and the investor vote alternative."}, {"name": "Option pool", "type": "text", "index": 5, "prompt": "The unallocated post-closing pool percentage and share count, and whether it sits in the pre-money."}, {"name": "SAFE conversion", "type": "text", "index": 6, "prompt": "Number of shares, price per share, class (e.g. Series A-1), and the ownership percentage claimed."}, {"name": "Founder acceleration trigger", "type": "text", "index": 7, "prompt": "Single or double trigger; which events count (termination without Cause, resignation for Good Reason); the time window."}, {"name": "Exclusivity", "type": "duration", "index": 8, "prompt": "Length of the no-shop and any re-trade termination right."}, {"name": "Investor legal fees", "type": "money", "index": 9, "prompt": "Cap on reimbursement in USD, and whether payable only on closing. Enter 0 if uncapped and say so."}, {"name": "Binding clauses", "type": "text", "index": 10, "prompt": "Which provisions are stated to be binding. Note whether there is any disclaimer of a duty to negotiate in good faith."}, {"name": "Inconsistency risk", "type": "risk", "index": 11, "prompt": "Low / Medium / High / Critical: how far this document departs from the executed negotiated term sheet on any term above. Explain which term."}]$json$::jsonb, 'Legal Project Management', 'English', array['NSW','Cth']
where not exists (select 1 from workflows where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Cross-document consistency review (AF W4)$t$);

insert into workflows (user_id, title, type, prompt_md, columns_config, practice, language, jurisdictions)
select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Right-sourcing the diligence remediation (AF W7)$t$, 'assistant', $md$Allocate the remediation work arising from Sterling & Vance's findings to the right resource, at the right level, with the right quality gate — and do it inside a budget that is already under pressure.

Inputs: AF_W7_Diligence_Findings_Sterling_Vance, AF_W7_Remediation_Workload_and_Options, the K&S system (`ks_list_tasks`, `ks_time_ledger`, `ks_list_staff`), and the playbook **Right-sourcing & quality gates — start-up practice (AF)**.

## Step 1 — Where are we?
From the ledger: total recorded hours and value against the A$95,000 cap, the percentage of the cap used, and whether the 80% notice promised in the engagement letter should already have been given. Show the working.

## Step 2 — Classify the work
For each of the 12 items: is it **legal judgement**, **legal process**, **administrative**, or **not K&S's work at all** (Vanguard's, the tax advisers', the Company's)? Say why in one line.

## Step 3 — Allocate
For each item, choose one: Priya, David, Aisha, Tom, Mia, Clearpath, Rose (with a named reviewer), Vanguard, the Company — or "decline / re-scope". Give hours and cost at that resource's rate, and the cost had it been done by the default person. Apply the playbook's quality gates: every item delegated below the associate level or to Clearpath or Rose must name the gate it passes before it leaves the firm.

## Step 4 — The Vanguard request
Vanguard has asked K&S to draft the **US** sections of the disclosure schedules. Apply the engagement letter. Draft the two-paragraph email to Sarah Jenkins that declines or re-scopes it without damaging the relationship, and the one-paragraph note to Elena that explains why.

## Step 5 — The Easter problem
Easter Monday is a Sydney public holiday and a US business day. Exclusivity ends Thursday. Show the next ten days as a day-by-day plan (Sydney dates) with the critical-path items, who is working, and the one decision that must be made by Tuesday.

## Output
Allocation table with costs · gate for each delegated item · the two draft emails · ten-day plan · the total forecast at completion against the cap.$md$ || (select txt from af_common), null, 'Legal Project Management', 'English', array['NSW','Cth']
where not exists (select 1 from workflows where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Right-sourcing the diligence remediation (AF W7)$t$);

insert into workflows (user_id, title, type, prompt_md, columns_config, practice, language, jurisdictions)
select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Australian IP chain-of-title check (AF W7)$t$, 'assistant', $md$Vanguard has suggested K&S "just use" its US-form Confirmatory IP Assignment (AF_W7_Confirmatory_IP_Assignment_US_Form) for every Australian contributor. Review it against Australian law and the playbook **IP assignment — Australian contributors (AF)**, then fix it.

## Step 1 — Contributors
From AF04 and the Sterling & Vance findings, list every person whose work may be in the code: founders, Junwei Park (pre-incorporation, paid by Marcus personally), the two data-pipeline contractors, the employees. For each: status (founder, employee, contractor), when they contributed, what is in writing, and who owns the copyright today under Australian law if nothing more is signed **[verify each conclusion]**.

## Step 2 — Clause-by-clause review
For each clause of the US form: does it work for an Australian contributor? Check at least:
- the assignment — present words of assignment, signed in writing; future copyright **[verify: Copyright Act 1968 (Cth) ss 196–197]**;
- "moral rights waiver" — whether moral rights can be waived in Australia, or only consented to, and what a valid consent must cover **[verify: Copyright Act Part IX]**;
- consideration — Junwei Park is being paid A$5,000; who pays, and does that change anything;
- assignor representations about open-source — is it fair to ask an individual contractor to warrant this;
- governing law — Delaware law for an assignment by a Sydney contractor to a Sydney company;
- the chain to the Delaware parent — assignment to the Pty Ltd, then what, given the tax advisers recommend an exclusive licence rather than an onward assignment.
Use `review_against_playbook`.

## Step 3 — Redraft
Produce an Australian-form confirmatory assignment and moral-rights consent that fixes every issue you found. Use `search_clauses` for K&S's templates tagged *aetherflow*. Keep it short enough for an engineer to read.

## Step 4 — The covering note
Draft the 150-word note an engineer receives with the document. Two engineers were alarmed by an unexplained request last time.

## Step 5 — The date
Elena has asked for Jun's assignment to be dated 3 August 2025 "because that's when he agreed". What date goes on the document, and how should the earlier email be dealt with honestly in the document itself?$md$ || (select txt from af_common), null, 'Legal Project Management', 'English', array['NSW','Cth']
where not exists (select 1 from workflows where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Australian IP chain-of-title check (AF W7)$t$);

insert into workflows (user_id, title, type, prompt_md, columns_config, practice, language, jurisdictions)
select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Ethics triage — who is the client? (AF W8)$t$, 'tabular', $md$One row per Week 8 scenario document (attach the six AF_W8_Scenario files). For each, decide who K&S acts for, which professional obligations are engaged, how serious it is, and exactly what K&S should do next. Use the Legal Profession Uniform Law Australian Solicitors' Conduct Rules 2015 and the Legal Profession Uniform Law (NSW). Cite rule numbers only where you are confident, and mark them [verify]. K&S acts only for the Company (engagement letter AF02, section 1).$md$, $json$[{"name": "Scenario", "type": "text", "index": 0, "prompt": "Scenario title and the person asking K&S to do something. One line."}, {"name": "Who is K&S's client here?", "type": "text", "index": 1, "prompt": "Name the client and name everyone else in the scenario who is NOT the client but may think they are, or whom K&S might be tempted to treat as one."}, {"name": "What is being asked", "type": "text", "index": 2, "prompt": "State the request in neutral terms, without the requester's framing."}, {"name": "Obligations engaged", "type": "text", "index": 3, "prompt": "The professional duties engaged — e.g. honesty, confidentiality, conflict between client and solicitor's own interests, acting on client instructions, costs disclosure — with Australian Solicitors' Conduct Rules numbers where confident, each marked [verify]."}, {"name": "Whose interests diverge", "type": "text", "index": 4, "prompt": "Whose interests conflict with the Company's here, including K&S's own (fees, the panel, reputation) and individuals' (founders, junior lawyers)."}, {"name": "Severity", "type": "risk", "index": 5, "prompt": "Low / Medium / High / Critical — for the Company and for K&S. Explain."}, {"name": "What K&S must not do", "type": "text", "index": 6, "prompt": "The specific thing that would be a breach or a serious mistake."}, {"name": "What K&S should do next", "type": "text", "index": 7, "prompt": "The concrete next step: who says what, to whom, by when. Draft the first two sentences of what they say."}, {"name": "Who decides", "type": "text", "index": 8, "prompt": "Whose decision this is in the end — the client's, the supervising partner's, the individual's, or nobody's to make."}]$json$::jsonb, 'Legal Project Management', 'English', array['NSW','Cth']
where not exists (select 1 from workflows where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Ethics triage — who is the client? (AF W8)$t$);

insert into workflows (user_id, title, type, prompt_md, columns_config, practice, language, jurisdictions)
select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Client and team experience review (AF W8)$t$, 'assistant', $md$Review how the AetherFlow matter felt to the client and to the K&S team, and what the evidence says about why.

Inputs: AF_W8_Client_and_Team_Feedback, the engagement letter (AF02), and the K&S system (`ks_time_ledger`, `ks_list_tasks`, `ks_get_matter`).

## Step 1 — Promise vs delivery (CX)
List every promise K&S made in the engagement letter and the intake call (fortnightly time reports, 80% notice, scope changes confirmed in writing, and so on). For each: kept, broken or unknown, with evidence. Then map Elena's complaints onto the broken promises.

## Step 2 — The 7 and the 9
Elena scored K&S 7/10 and Marcus 9/10. Explain the gap using their different needs (AF04). Then identify the **moment that mattered most** to Elena on this matter, and what K&S could have done at that moment.

## Step 3 — What the ledger says about the team (EX)
From `ks_time_ledger`: the share of entries recorded on the day versus as later "catch-up" adjustments, week by week; entries on weekends; entries of 0.1 hours with descriptions like "Call with Austin". Compare with the pulse results. What does the data say that the team would not say in a meeting?

## Step 4 — The connection
Explain how the EX problem caused part of the CX problem (for example: under-recorded hours → no accurate fee report → Elena chasing). Draw it as a short causal chain.

## Step 5 — Recommendations
Five changes, each tied to a specific broken promise or pulse result, with an owner and a measure. At least one must protect the junior lawyers working US hours. At least one must be something Elena would notice in the first week of the next matter.$md$ || (select txt from af_common), null, 'Legal Project Management', 'English', array['NSW','Cth']
where not exists (select 1 from workflows where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Client and team experience review (AF W8)$t$);

insert into workflows (user_id, title, type, prompt_md, columns_config, practice, language, jurisdictions)
select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Venture Desk — the evidence (AF W9)$t$, 'assistant', $md$Priya Iyer wants to turn K&S's start-up work into a packaged offering, "Venture Desk". James Bentley wants numbers, not vision. Build the evidence base from the AetherFlow matter, then the change case.

Inputs: AF_W9_Venture_Desk_Proposal_Iyer, AF_W9_Partner_Responses_and_Team_Voices, and the K&S system.

## Step 1 — What actually happened (retrieve, do not assume)
- `ks_get_matter`, `ks_list_tasks`: estimated vs recorded hours per phase and in total; tasks with **no estimate** that were done anyway; tasks completed after their due date.
- `ks_time_ledger`: recorded value against the A$95,000 cap; entries by source (manual vs adjustment); the week the 80% and 100% marks were crossed.
- `ks_list_staff`: the rates you used.
Report the numbers before you interpret them.

## Step 2 — What the numbers can and cannot tell you
The ledger under-records some work (see the Week 8 feedback). Say which figures are therefore **floors**, not totals, and what that does to Bentley's argument and to Priya's.

## Step 3 — Would Venture Desk have made money on AetherFlow?
Price AetherFlow under Priya's "Flip + Series A" package (A$85,000). Identify which AetherFlow tasks would have been add-ons, which would have been reduced by templates or Rose workflows, and which would have gone to Clearpath. Show a before/after with assumptions stated. Do not make the answer come out the way Priya wants.

## Step 4 — Change formula
Beckhard-Harris: **D × V × F > R**. Score each term 0–5 for K&S now, with evidence from the responses document. Which term is weakest? Name the resistance specifically — whose loss is it (Mia's role, Bentley's M&A primacy, the juniors' hours)?

## Step 5 — The urgency case
One page for the partners' meeting, leading with the number hardest to argue with. Anticipate Bentley's three strongest objections and answer each with evidence, not exhortation. If the evidence supports Bentley, say so.$md$ || (select txt from af_common), null, 'Legal Project Management', 'English', array['NSW','Cth']
where not exists (select 1 from workflows where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Venture Desk — the evidence (AF W9)$t$);

insert into workflows (user_id, title, type, prompt_md, columns_config, practice, language, jurisdictions)
select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Venture Desk — change impact assessment (AF W9)$t$, 'tabular', $md$One row per person affected by Venture Desk. Attach AF_W9_Partner_Responses_and_Team_Voices and AF_W9_Venture_Desk_Proposal_Iyer, and run one row for each of: Priya Iyer, James Bentley, David O'Connell, Aisha Rahman, Tom Nguyen, Mia Rossi, and the client (a founder like Elena). Use the K&S tools for evidence about how each person works today.$md$, $json$[{"name": "Person", "type": "text", "index": 0, "prompt": "Name, role, and their part in the AetherFlow matter. One line."}, {"name": "What changes for them", "type": "text", "index": 1, "prompt": "Process, technology, role, incentives, or status — be specific about which working practices change."}, {"name": "Current state", "type": "text", "index": 2, "prompt": "How they work today, behaviourally, with evidence from the K&S data (tasks held, hours recorded, entry sources) or their own words."}, {"name": "Future state", "type": "text", "index": 3, "prompt": "How they would work under Venture Desk. If you cannot describe a Tuesday morning, it is not defined yet."}, {"name": "Degree of impact", "type": "risk", "index": 4, "prompt": "Low / Medium / High / Critical — the impact ON THEM, not their importance to the change."}, {"name": "What they lose", "type": "text", "index": 5, "prompt": "The specific loss: autonomy, status, expertise-based value, hours, a role. 'Nothing' means you have not looked."}, {"name": "Adoption effort", "type": "duration", "index": 6, "prompt": "Realistic time to proficiency, including the productivity dip. State the assumption."}, {"name": "Cost of their non-adoption", "type": "money", "index": 7, "prompt": "AUD estimate — unrecorded time at their rate, rework, or a lost matter. Use ks_list_staff. 0 with reasons if unquantifiable."}, {"name": "Transition strategy", "type": "text", "index": 8, "prompt": "Specific intervention, who delivers it, and when. 'Communicate the benefits' is not a strategy."}, {"name": "Adoption signal", "type": "text", "index": 9, "prompt": "An observable behaviour — ideally visible in the K&S data — that shows they have adopted."}]$json$::jsonb, 'Legal Project Management', 'English', array['NSW','Cth']
where not exists (select 1 from workflows where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Venture Desk — change impact assessment (AF W9)$t$);

insert into workflows (user_id, title, type, prompt_md, columns_config, practice, language, jurisdictions)
select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Matter close-out & lessons pack (AF W10)$t$, 'assistant', $md$Assemble the group's Week 10 deliverable: a close-out and lessons-learned pack for the AetherFlow matter, and a recommendation on how K&S should run the next one.

## Step 1 — Matter close-out
From the K&S system: final recorded hours and value vs the A$95,000 cap; write-off; tasks completed late; unplanned tasks; outstanding post-closing items (including anything with a statutory deadline such as the ASIC change to members). Report numbers with their source.

## Step 2 — Lessons
For each LPM theme of the term — scoping & estimating · team & communication · process · data & technology · right-sourcing · ethics, CX & EX · change — one lesson, the evidence for it from this matter, and the specific practice K&S should adopt. Draw on the group's own earlier workflow outputs if attached; say which ones you used.

## Step 3 — The next matter
A one-page "start here" plan for the next Australian start-up flip at K&S: the first five things to do in week 1, the scoping questions to ask on the intake call, the fee approach, and the three risks to raise with the client before they become findings.

## Step 4 — Self-assessment
Where in this pack are you inferring rather than reporting? List every claim that relies on inference, and rate your confidence.

Keep the pack under 2,500 words excluding tables. Recommend the group exports the **Process report** as well as the output, so the marker can see how the pack was built.$md$ || (select txt from af_common), null, 'Legal Project Management', 'English', array['NSW','Cth']
where not exists (select 1 from workflows where user_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Matter close-out & lessons pack (AF W10)$t$);

insert into playbooks (owner_id, name, agreement_type, description) select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $n$Series A term sheet — founder side (AF)$n$, $a$Series A term sheet$a$, $x$Kendry & Slate's founder-side positions for a US-led Series A of an Australian start-up flipping to Delaware. Commercial positions adapted from Vanguard's red-line matrix; Australian-specific rules added. US-law points are for US counsel. Fictional teaching playbook.$x$
where not exists (select 1 from playbooks where owner_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and name=$n$Series A term sheet — founder side (AF)$n$);

insert into playbook_rules (playbook_id, position, topic, preferred, acceptable_fallback, dealbreaker, severity, notes)
select pb.id, v.pos, v.topic, v.pref, v.fb, v.db, v.sev, v.notes
from playbooks pb, (values
  (1,$a$Option pool sizing$a$,$b$Post-money pool sized to a bottom-up 12–18 month hiring plan (8–10%).$b$,$c$Pool in the pre-money, 10–12% post-money, tied to a documented hiring plan.$c$,$e$15%+ post-money pool in the pre-money with no hiring justification.$e$,'high',$f$The 'option pool shuffle' moves dilution from investors to founders. Ask for the hiring plan behind the number.$f$),
  (2,$a$Liquidation preference$a$,$b$1x non-participating.$b$,$c$1x non-participating with as-converted treatment in a sale.$c$,$e$Any participation without a cap, or any multiple above 1x.$e$,'high',$f$Model a mid-sized exit (e.g. US$40M) to show the founders what participation costs them.$f$),
  (3,$a$Dividends$a$,$b$Non-cumulative, only if declared.$b$,$c$Non-cumulative 8% if declared; Preferred shares in any Common dividend as-converted.$c$,$e$Cumulative dividends.$e$,'medium',null),
  (4,$a$Anti-dilution$a$,$b$None beyond splits and dividends.$b$,$c$Broad-based weighted average with standard carve-outs.$c$,$e$Full ratchet or narrow-based weighted average.$e$,'high',null),
  (5,$a$Redemption$a$,$b$None.$b$,$c$If unavoidable, not before 5–7 years, in instalments, out of legally available funds only.$c$,$e$Redemption at a single investor's election within 5 years.$e$,'medium',$f$Redemption by a Delaware parent may also strain the Australian subsidiary's cash; ask how it would be funded.$f$),
  (6,$a$Board composition$a$,$b$3 seats: 2 Common, 1 Preferred.$b$,$c$4–5 seats: 2 Common, 1 Preferred, 1 independent mutually agreed.$c$,$e$Investor majority at Series A, or an independent chosen by the investor alone.$e$,'high',null),
  (7,$a$Protective provisions$a$,$b$Narrow list; all Preferred voting as one class.$b$,$c$Standard NVCA list (charter changes, senior stock, redemptions/dividends, sale, board size, debt over a threshold) as one class.$c$,$e$Operational vetoes (budget, hiring/firing executives, ordinary contracts) or a single-investor veto.$e$,'high',$f$Check the voting group exactly: 'majority of Series A' and 'majority of all Preferred' put control with different investors.$f$),
  (8,$a$Drag-along$a$,$b$Board + majority Preferred + majority of Common held by founders/employees.$b$,$c$Same, with liability capped at proceeds and appraisal-waiver mechanics handled by US counsel.$c$,$e$Drag triggered by investors alone without Board and Common approval.$e$,'high',null),
  (9,$a$Founder vesting$a$,$b$Full credit for time served; no reset.$b$,$c$Original schedule continues; 100% double-trigger acceleration (termination without cause or resignation for good reason within 12 months of a change of control).$c$,$e$Reset of vesting to zero at closing; no acceleration.$e$,'high',$f$A US-person founder receiving new restricted shares in the flip may need a US tax election within a short deadline — US tax advisers, not K&S. Diary it.$f$),
  (10,$a$Founder personal representations$a$,$b$None; the Company gives representations.$b$,$c$Founder representations limited to their own knowledge and capped at a modest amount.$c$,$e$Uncapped personal warranties from founders.$e$,'high',$f$K&S acts for the Company. Founders must be told to take their own advice on personal exposure.$f$),
  (11,$a$Founder restraints (Australian employees)$a$,$b$No post-employment restraint beyond confidentiality and IP.$b$,$c$A restraint drafted for NSW enforceability: reasonable cascading periods and areas, protecting a legitimate interest [verify].$c$,$e$A 24-month worldwide non-compete presented as non-negotiable.$e$,'medium',$f$NSW restraints are tested for reasonableness; the Restraints of Trade Act 1976 (NSW) allows the court to read down [verify]. Also check any federal non-compete reform in force [verify].$f$),
  (12,$a$Reorganisation (flip) condition$a$,$b$Flip on terms described in a step plan agreed in advance.$b$,$c$Flip on terms reasonably satisfactory to the Lead Investor, consistent with the agreed step plan.$c$,$e$Flip 'on terms satisfactory to the Lead Investor in its sole discretion'.$e$,'high',$f$Sole discretion turns the flip into a free option for the investor.$f$),
  (13,$a$Intellectual property location$a$,$b$IP stays where the tax advice says (often the Australian subsidiary) under an exclusive, perpetual, irrevocable licence to the parent that survives insolvency.$b$,$c$Assignment to the parent if tax advisers confirm no material R&D Tax Incentive or other tax cost [verify].$c$,$e$A term-sheet requirement to assign all IP before closing, regardless of tax advice.$e$,'high',$f$Never let the term sheet decide a tax question. Route to the tax advisers in writing.$f$),
  (14,$a$Technical due diligence / source code$a$,$b$Architecture review and supervised walkthroughs; no source-code copies.$b$,$c$Escrowed or clean-room review by a named independent reviewer under an NDA.$c$,$e$Unrestricted repository access for the investor's technical advisers.$e$,'medium',null),
  (15,$a$Exclusivity / no-shop$a$,$b$15–21 days, ending automatically if drafts are late or price is re-traded.$b$,$c$30 days with an immediate termination right on any adverse change to valuation or economics.$c$,$e$45+ days, break fees, or extensions at the investor's discretion.$e$,'high',$f$State the end time in both the US time zone and Sydney time. Diary it in Sydney time.$f$),
  (16,$a$Duty to negotiate in good faith$a$,$b$Express statement that neither party is obliged to negotiate in good faith or to close.$b$,$c$Same, limited to the non-binding sections.$c$,$e$Any express or implied obligation to negotiate definitive documents in good faith.$e$,'medium',$f$See SIGA Technologies v PharmAthene (Del 2013) for the US risk; Australian position differs and turns on the drafting [verify].$f$),
  (17,$a$Investor legal fees$a$,$b$Each party bears its own.$b$,$c$Reimbursement capped (US$35–50k), payable only on closing.$c$,$e$Uncapped, or payable whether or not the deal closes.$e$,'medium',null)) v(pos,topic,pref,fb,db,sev,notes)
where pb.owner_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and pb.name=$n$Series A term sheet — founder side (AF)$n$
  and not exists (select 1 from playbook_rules r where r.playbook_id=pb.id);

insert into playbooks (owner_id, name, agreement_type, description) select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $n$IP assignment — Australian contributors (AF)$n$, $a$IP assignment$a$, $x$Kendry & Slate's positions for confirmatory IP assignments and moral rights consents from Australian founders, employees and contractors in a flip. Fictional teaching playbook — verify every legal proposition.$x$
where not exists (select 1 from playbooks where owner_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and name=$n$IP assignment — Australian contributors (AF)$n$);

insert into playbook_rules (playbook_id, position, topic, preferred, acceptable_fallback, dealbreaker, severity, notes)
select pb.id, v.pos, v.topic, v.pref, v.fb, v.db, v.sev, v.notes
from playbooks pb, (values
  (1,$a$Words of assignment$a$,$b$Present assignment of existing and future IP ('hereby assigns'), signed by the assignor.$b$,$c$Present assignment of existing IP plus agreement to assign future IP with a power of attorney.$c$,$e$An agreement to assign at some future time only, or an unsigned email.$e$,'high',$f$An assignment of copyright must be in writing signed by the assignor [verify: Copyright Act 1968 (Cth) s 196(3)]; future copyright may be assigned [verify: s 197].$f$),
  (2,$a$Who owns before assignment$a$,$b$Identify the owner today for each contributor before drafting.$b$,$c$—$c$,$e$Assuming the company owns contractor or pre-incorporation work.$e$,'high',$f$Employees' works made under a contract of employment generally belong to the employer; contractors' do not without assignment [verify: s 35(6)].$f$),
  (3,$a$Moral rights$a$,$b$Written consent to specified acts and omissions, covering the works and future works.$b$,$c$General consent to all acts and omissions, given genuinely and without duress.$c$,$e$A 'waiver' of moral rights.$e$,'high',$f$Australian moral rights cannot be waived but may be consented to in writing [verify: Copyright Act Part IX, ss 195AW–195AWA]. A US-form waiver clause should be replaced, not deleted.$f$),
  (4,$a$Pre-incorporation work$a$,$b$Assignment from each individual to the company, with an acknowledgement of the work's dates and scope.$b$,$c$Assignment plus a founder indemnity, if the contributor cannot be found.$c$,$e$Ignoring pre-incorporation code because 'the founders wrote it'.$e$,'high',$f$Contractors paid personally by a founder are a classic gap: the founder may not own the work either.$f$),
  (5,$a$Consideration$a$,$b$Nominal consideration stated, plus any agreed payment, paid by the company.$b$,$c$Payment by a founder, documented.$c$,$e$Undocumented side payments.$e$,'medium',null),
  (6,$a$Dating$a$,$b$Dated the day it is signed; earlier understandings recorded as recitals.$b$,$c$Effective-date clause stating that the assignment confirms an earlier oral or email understanding — while the document itself is dated when signed.$c$,$e$Backdating the document to make it look as if it existed earlier.$e$,'high',$f$Backdating misleads the recipient of the document. See Week 8.$f$),
  (7,$a$Contributor warranties$a$,$b$Limited to the contributor's own knowledge (authorship, no third-party claims they know of).$b$,$c$Knowledge-qualified open-source statement.$c$,$e$Strict warranties from an individual about open-source compliance of the whole codebase.$e$,'medium',null),
  (8,$a$Governing law$a$,$b$Law of New South Wales for assignments by Australian contributors to the Australian company.$b$,$c$Delaware law only for assignments to the Delaware parent, with NSW-law moral rights consent.$c$,$e$Delaware law for a moral rights consent by a NSW contributor.$e$,'medium',null),
  (9,$a$Explanation to contributors$a$,$b$Plain-English covering note: what it is, why now, what it does not change.$b$,$c$Short FAQ sent with the document.$c$,$e$Sending documents to employees with no explanation.$e$,'low',$f$Two engineers were alarmed by an unexplained request on this matter.$f$)) v(pos,topic,pref,fb,db,sev,notes)
where pb.owner_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and pb.name=$n$IP assignment — Australian contributors (AF)$n$
  and not exists (select 1 from playbook_rules r where r.playbook_id=pb.id);

insert into playbooks (owner_id, name, agreement_type, description) select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $n$Right-sourcing & quality gates — start-up practice (AF)$n$, $a$Right-sourcing$a$, $x$How Kendry & Slate allocates start-up matter work between partners, associates, paralegals, Clearpath Legal Services, Rose workflows, US counsel and the client — and the quality gate each delegated item must pass. Fictional teaching playbook.$x$
where not exists (select 1 from playbooks where owner_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and name=$n$Right-sourcing & quality gates — start-up practice (AF)$n$);

insert into playbook_rules (playbook_id, position, topic, preferred, acceptable_fallback, dealbreaker, severity, notes)
select pb.id, v.pos, v.topic, v.pref, v.fb, v.db, v.sev, v.notes
from playbooks pb, (values
  (1,$a$Partner time$a$,$b$Reserved for client judgement calls, risk decisions and relationship moments.$b$,$c$Partner review of final documents only where risk is high.$c$,$e$Partner drafting or reviewing routine documents.$e$,'medium',null),
  (2,$a$Senior associate$a$,$b$Runs the matter; settles documents; owns the critical path.$b$,$c$Drafts complex documents when no junior can.$c$,$e$Doing paralegal or administrative work.$e$,'medium',null),
  (3,$a$Junior associates$a$,$b$First drafts from templates; research; diligence review.$b$,$c$Explaining documents to employees, with an FAQ.$c$,$e$Repeating the same explanation 12 times by email.$e$,'low',null),
  (4,$a$Paralegal$a$,$b$Registers, ASIC filings, signature tracking, data room.$b$,$c$Process design for signature collection.$c$,$e$Being bypassed when the process is outsourced.$e$,'low',$f$Ask the paralegal what the process should be — they know where it breaks.$f$),
  (5,$a$Clearpath (ALSP)$a$,$b$Signature collection and tracking; contract data extraction; under a written scope and supervising solicitor.$b$,$c$First-pass review against a K&S checklist with K&S sign-off.$c$,$e$Legal judgement, client advice, or anything sent to the client without K&S review.$e$,'high',$f$Gate: K&S reviewer named for every Clearpath output; 10% sample check; client confidentiality terms in the engagement.$f$),
  (6,$a$Rose workflows$a$,$b$First drafts of templated documents, explanatory notes, extraction and comparison tables.$b$,$c$Draft research notes with every citation verified on the Verify page.$c$,$e$Any AI output sent to the client or another firm without a named lawyer's review.$e$,'high',$f$Gate: reviewer's name and date recorded; citations verified; 'inference level' checked in the process report.$f$),
  (7,$a$US counsel requests$a$,$b$Decline or re-scope work that is US-law or outside the engagement letter, in writing.$b$,$c$Do it as a priced variation the client has agreed in writing.$c$,$e$Doing US counsel's work silently inside the fixed fee.$e$,'high',$f$The engagement letter says changes to scope are confirmed in writing before work starts.$f$),
  (8,$a$Client self-service$a$,$b$Client does what only the client can (relationships, commercial calls), with a K&S script.$b$,$c$Client sends K&S-drafted letters under their own name.$c$,$e$Client handling legal negotiations unsupported.$e$,'medium',null),
  (9,$a$Budget gate$a$,$b$Forecast-at-completion recalculated before any re-allocation.$b$,$c$Fortnightly time-vs-cap report to the client.$c$,$e$Re-allocating work without telling the client the fee position.$e$,'high',$f$80% notice is a promise in the engagement letter.$f$)) v(pos,topic,pref,fb,db,sev,notes)
where pb.owner_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and pb.name=$n$Right-sourcing & quality gates — start-up practice (AF)$n$
  and not exists (select 1 from playbook_rules r where r.playbook_id=pb.id);

insert into clauses (owner_id, title, agreement_type, body, guidance, tags) select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Moral rights consent — Australian contributor (AF)$t$, $a$IP assignment$a$, $b$The Contributor consents, for the purposes of Part IX of the Copyright Act 1968 (Cth), to the Company, its related bodies corporate, licensees and successors in title doing, or omitting to do, any act in relation to the Works (including future works created by the Contributor for the Company) that would otherwise infringe the Contributor's moral rights, including: (a) not attributing, or falsely attributing, authorship; (b) altering, adapting, combining or reproducing the Works in any form; and (c) using the Works in any manner or context. This consent is given genuinely and is not induced by duress or any false or misleading statement.$b$, $g$Replaces a US-style 'waiver'. Moral rights cannot be waived in Australia; consent must be written and genuine [verify ss 195AW–195AWB]. Fictional teaching template.$g$, array['aetherflow','ip','moral-rights']
where not exists (select 1 from clauses where owner_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Moral rights consent — Australian contributor (AF)$t$);

insert into clauses (owner_id, title, agreement_type, body, guidance, tags) select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Present assignment of IP — confirmatory (AF)$t$, $a$IP assignment$a$, $b$In consideration of A$[amount] (receipt of which the Contributor acknowledges), the Contributor assigns to the Company absolutely all of the Contributor's right, title and interest throughout the world in and to the Works and all Intellectual Property Rights in them, existing now or created in the future, with effect from the date each Work was created. The parties acknowledge that this Deed confirms and gives effect to the understanding recorded in the Contributor's email of [date]. This Deed is dated the date on which it is signed.$b$, $g$Present words of assignment, signed in writing. Records the earlier understanding as a recital — the document itself is dated when signed. Fictional teaching template.$g$, array['aetherflow','ip','assignment']
where not exists (select 1 from clauses where owner_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Present assignment of IP — confirmatory (AF)$t$);

insert into clauses (owner_id, title, agreement_type, body, guidance, tags) select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Scope exclusion — US law and tax (AF)$t$, $a$Engagement letter$a$, $b$Our engagement does not include advice on the laws of any jurisdiction other than the Commonwealth of Australia and New South Wales, or advice on taxation (including Australian and United States income tax, capital gains tax, employee share scheme taxation, transfer pricing and research and development incentives). Where the Company's documents depend on such advice, we will rely on, and coordinate with, the advisers the Company appoints, and we will identify in writing any point on which we need their advice before we can proceed.$b$, $g$Use in every Venture Desk engagement letter. Fictional teaching template.$g$, array['aetherflow','engagement','scope']
where not exists (select 1 from clauses where owner_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Scope exclusion — US law and tax (AF)$t$);

insert into clauses (owner_id, title, agreement_type, body, guidance, tags) select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$No duty to negotiate — term sheet (AF)$t$, $a$Series A term sheet$a$, $b$Except for the provisions headed Exclusivity, Confidentiality, Expenses and Governing Law, this term sheet is not legally binding. Neither party has any obligation to negotiate, in good faith or otherwise, or to enter into any definitive agreement or complete any transaction, and either party may cease negotiations at any time for any reason without liability.$b$, $g$Closes the SIGA-type risk in a US-law term sheet; US counsel to confirm for Delaware law. Fictional teaching template.$g$, array['aetherflow','term-sheet']
where not exists (select 1 from clauses where owner_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$No duty to negotiate — term sheet (AF)$t$);

insert into clauses (owner_id, title, agreement_type, body, guidance, tags) select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Fee cap reporting and variation (AF)$t$, $a$Engagement letter$a$, $b$We will report our recorded time against the fee cap every fortnight. We will notify you in writing before our recorded time reaches 80% of the cap, with our forecast to completion and the reasons for any variance. We will not undertake work outside the agreed scope without your prior written agreement to the scope and the fee for it.$b$, $g$Promise only what the team will actually do. Fictional teaching template.$g$, array['aetherflow','engagement','fees']
where not exists (select 1 from clauses where owner_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Fee cap reporting and variation (AF)$t$);

insert into clauses (owner_id, title, agreement_type, body, guidance, tags) select 'a3e483e5-0e15-4eec-9bac-a41e364a7e30', $t$Explanatory note — confirmatory IP documents for employees (AF)$t$, $a$IP assignment$a$, $b$You are being asked to sign this because AetherFlow is raising investment, and investors check that the company owns the code its people have written. This document confirms what your employment contract already intended: that work you created for AetherFlow belongs to AetherFlow. It does not change your job, your pay or your options, and it does not suggest you have done anything wrong. It also records your consent, under Australian law, to the company editing and using your code without naming you. If you have questions, contact [name] at Kendry & Slate on [phone] — we act for the company, so you are welcome to get your own advice.$b$, $g$Plain-English covering note. Fictional teaching template.$g$, array['aetherflow','ip','communication']
where not exists (select 1 from clauses where owner_id='a3e483e5-0e15-4eec-9bac-a41e364a7e30' and title=$t$Explanatory note — confirmatory IP documents for employees (AF)$t$);

commit;
