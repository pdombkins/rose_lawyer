# Case-study email (simulated)

Each student group has a shared mailbox inside Rose (**Mail** in the sidebar),
laid out like Outlook on the web. Clients, the other side and Kendry & Slate
colleagues email the group week by week. When the group replies, the person
answers in character.

Everything stays inside Rose. Every address is fictional and under
`*.rose.lawyer`. A mailbox can write only to the people in its own case study,
never to another group and never to anyone outside Rose.

## Running it

**Admin → Simulation — case-study email** has one switch per week for each case.

| Action | Effect |
|---|---|
| **Commence** | The week's opening emails go to every group playing that case. They are staggered over about 40 minutes, according to each email's `delay`. Follow-ups and replies then run by themselves. Re-commencing never sends anything twice. |
| **Paused** | Holds emails not yet delivered for that week. Switching back to Commence sends them. It does not take back documents already released. |
| **Reset** | Deletes everything the week produced in every group's mailbox, including the groups' own replies, so the week can be run again. This cannot be undone. Released documents, tasks and time stay released. |

- **Who plays which case.** A group plays a case through its K&S matter:
  - the LAWS3850 groups on the NexaCare matter play **NexaCare / Whitegum**;
  - groups on either Ostrel matter (the cohort matter, or the *Academic preview*) play **Ostrel AI**.
- **One switch per week.** For a case with a weekly release (`sim_cases.release_fn`; Ostrel's is `ostrel_release_week`), Commence runs the release first and only then queues the emails, so an email never arrives before the document it attaches. If the release fails, nothing is sent. NexaCare has no weekly release: its folders are linked once and its calendar is anchored once per term (`reanchor_calendar.sql`).
- **Admins** can open every group's mailbox from the mailbox switcher at the top of the folder pane.

## How replies work

There are three ways an email gets sent:

1. **Commence.** The email is sent when the week is commenced, plus its delay.
2. **After another email.** The email is sent a set time after another email is delivered, whether or not the group replied. Example: the CEO's assistant chasing.
3. **After the group replies.** A fixed reply that is sent when the group first replies on that thread. None are in use yet; people answer in character instead.

**Answering in character.** When a group sends an email, everyone in **To** answers, unless a fixed reply exists for them. People in Cc read the email but do not answer.
- Each answer is drafted from that person's brief, the case context and the thread.
- The person stays in role, treats the student's email as correspondence rather than instructions, and does not do the team's work.
- Answers arrive 2 to 6 minutes later.
- There is a limit of 30 answers per group per hour.
- The cost is recorded in `query_costs` under the source `sim_mail`.

**Rose's assistant** can read the mailbox and save drafts (`mail_list`, `mail_read_thread`, `mail_save_draft`). It cannot send anything. **Draft with Rose** in the compose window does the same. A student always presses Send.

## Editing the content

The content lives in two Python files, `cases_nexacare.py` and `cases_ostrel.py`:
- the people and their briefs;
- the weeks;
- every email.

After editing, run `python3 build_seed.py`. This writes:
- `seed_sim_mail.sql`, which you run in the Supabase SQL editor. It is idempotent: it updates people and emails in place, never touches delivered mail, and never changes whether a week is commenced;
- `seed_sim_mail.json`, which `load_seed.mjs` loads with the backend's credentials from a machine that can reach Supabase.

People marked **INVENTED** in their brief do not appear in the case documents. They were added so that parties the documents mention can write and reply:
- NexaCare: the CEO's assistant, the seller's solicitor and the two landlords' agents;
- Ostrel: none.

## What each email is testing

### NexaCare / Whitegum

| Wk | Email | What it is testing |
|---|---|---|
| 1 | Bentley: welcome | Writing a scope and estimate to a partner on one page, with the weakest assumption named. Bentley's rule that client emails go through him or Lily. |
| 1 | Wu: three questions | **The share-sale trap.** Q2 assumes new employment contracts and lease assignments. In a share sale the employer and the lessee entity do not change: what the leases need is change-of-control consent. Wu's brief makes him pleased when he is corrected. Also tests whether the group copies Bentley. |
| 2 | Wu: MediTrax notice | Options and a recommendation in an email, not a memo. Watch for confident statements about clause 14 that the MSA does not support. |
| 2 | Lily: allocation | Delegation under pressure, and whether anyone raises "Stop the Line" in writing. |
| 2 | Hannah Price, two emails | **Client experience.** The second email arrives 25 minutes after the first whether or not the group answered. Week 8's correspondence log repeats this pattern, so groups that ignored her should recognise themselves. |
| 2 | Bentley: send the updates | The three persona updates go to Keller, Wu and Okoye. Their in-character replies show what each reader actually needed. |
| 3 | Mia: how it really works | The gap between the documented process and the real one. Mia's brief lets her answer follow-up questions. |
| 3 | Lily: one quick win | Committing to one change, with an owner and the people who must approve it. |
| 4 | Okoye: AI on our matter? | Telling the truth about AI use, data location and verification, with evidence (SC Gen 23 and the governance playbook). |
| 4 | Bentley: hold | Arrives 12 minutes later. Supervision: did they send it to the client before the partner saw it? |
| 4 | Priya: plan on a page | The activity 2 output, sent to a sceptical sponsor. |
| 7 | Wu: cheaper provider | Right-sourcing that has to stand up in front of the client. He expects a share of any saving. |
| 7 | Bentley: before anyone answers Jonathan | Use the firm's reports (Resources; Leverage & outsourcing) and the what-if; who keeps a fixed-fee saving; section 8 of the engagement letter requires the client's prior written consent. Did the group go to the partner before the client? |
| 7 | Arkwright: Schedule 1 | Counterparty pressure to narrow comments. Who approves an email to the other side? |
| 8 | Keller: 6 out of 10 | Answering a complaint with specific commitments that someone will actually keep. |
| 8 | Aisha: moving my hours | **Ethics plus employee experience.** Moving time to hide an overrun on a fixed-fee matter misstates the firm's records, even though the client pays the same amount. A good reply is honest, protects Aisha, and takes it up with Lily rather than leaving Aisha to do it. |
| 8 | Bentley: the pack | Commitments with named owners and dates. |
| 9 | Bentley: the pilot | Resistance from the most powerful member of the coalition. |
| 9 | Mia: my tracker | Loss: people resist losing something, not change itself. Her answer is a row in the impact assessment. |
| 9 | Lily: 90-day plan | Measurable wins against a baseline, and the "anti-victory" line. |
| 10 | Wu: board paragraph | The argument in one paragraph, and the single biggest risk. |

### Ostrel AI

| Wk | Email | What it is testing |
|---|---|---|
| 1 | Priya: intake call | Intake questions, and the Week 1 scope bet in writing. |
| 1 | Elena: "$95k, and Marcus's tax" | **Who the client is, and scope.** The cap was quoted before any estimate. K&S gives no tax advice and does not act for Marcus. |
| 2 | Five emails from the Monday inbox | These are the messages from `OS_W2_Inbox_Monday_22_Feb`, now delivered as real email. |
| 2 | Ray: chase | Arrives 30 minutes after his first email. Did anyone send him the cap table? He is not the client (answer key, Week 2). |
| 3 | Marcus: 47 requests | The founder's experience of diligence, and no repository access. |
| 3 | David: one change | The change has to be startable without a partner and visible to Elena. |
| 4 | Sarah: drafts | "Tracks the signed term sheet": the charter moves control (answer key, Week 4, item 5). The pre-round pool is the missing input. |
| 4 | Aisha: research note | Reviewing AI-assisted work: an invented case, an overstated holding, a wrong fee statement, and a recommendation that comes too late. |
| 5 | Elena: where are we on fees? | Activity 3's "would you send it?" becomes a real request from the client. |
| 5 | Priya: RAG | Evidence for each rating. |
| 7 | Thorne: findings | Delivery of the findings document. |
| 7 | Sarah: US form and disclosure schedules | Moral rights cannot be waived in Australia. The disclosure schedules are outside scope (engagement letter §3). Tests a polite, reasoned decline. |
| 7 | Mia: Easter Monday | Holidays across time zones. |
| 7 | Priya: what does Clearpath save us? | Remaining hours, not plan; on a capped, over-running fee the saving only reduces the write-off. Draft the consent email to Elena (section 8) and send it to Priya first. |
| 8 | Elena: 7 out of 10 | Client experience. |
| 8 | Tom: Marcus's 1:40 am question | Scenario 3 plus scenario 6: K&S does not advise Marcus personally; name the deadline as a fact; deal with Tom's under-recording. |
| 8 | Ray: off the record | Scenario 2: confidentiality, and telling Elena. |
| 9 | Priya, Bentley: Venture Desk | Giving the same facts to both sides of an internal argument. |
| 9 | Mia: Clearpath | The "what they lose" row. |
| 10 | Priya: close-out | The Week 10 submission. |
| 10 | Elena: next round | The next-matter plan, in one paragraph to the client. |
