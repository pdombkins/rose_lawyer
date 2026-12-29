"""Ostrel AI — simulated email content (28 Dec 2026).

All people, firms and addresses are fictional and under *.rose.lawyer.
Week 2's opening emails reproduce OS_W2_Inbox_Monday_22_Feb, so the
group now receives the inbox rather than reading about it.
"""

CASE = {
    "id": "ostrel",
    "title": "Ostrel AI",
    "matters": ["af000000-0000-4000-8000-000000000001", "af100000-0000-4000-8000-000000000001"],
    "firm_domain": "kendryslate.rose.lawyer",
    "context": """Kendry & Slate (K&S), Sydney, is Australian counsel to the COMPANY, Ostrel AI Pty Ltd (matter KS-2027-0112), an 18-month-old supply-chain AI start-up. Horizon Peak Ventures (Menlo Park) will lead a US$12M Series A only into a Delaware corporation, so Ostrel is flipping: a new Delaware parent, existing shareholders swap into it. K&S does not act for the founders personally or for any investor, and gives no US-law and no tax advice. US counsel to the company: Vanguard Emerging Growth LLP. Investor counsel: Sterling & Vance LLP. Tax: Barlow Kemp Tax (Australia) and Vanguard's tax group (US). Fee capped at A$95,000 + GST, half deferred until the Series A closes; the engagement letter promises a fortnightly report of time against the cap and notice before 80%.
Calendar (Sydney time, UNSW T1 2027): Wk1 15 Feb intake; Wk2 22 Feb term sheet arrives, expires 5 pm PT Mon 1 Mar = 12 noon AEDT Tue 2 Mar; Wk3 term sheet signed, 30-day exclusivity; Wk4 financing drafts, US clocks change Sun 14 Mar; Wk5 flip completes Fri 19 Mar; Wk7 diligence findings, Easter; Wk8 Sydney clocks change Sun 4 Apr, closing call Fri 9 Apr 3:00 am AEST; Wk9 ASIC change-to-members deadline Fri 16 Apr, Marcus's US election window ends 18 Apr; Wk10 close-out.
Known issues: Marcus Vance is a US citizen in Austin; Junwei (Jun) Park wrote pre-incorporation code as a contractor paid by Marcus personally; moral rights cannot be waived in Australia; Ray Delgado (Lone Star) is an investor, not the client. The student group is a team of K&S lawyers working with David O'Connell; their mailbox is the group's.""",
}

P = {}
def persona(slug, name, title, org, email, side, brief, signature, ai=True):
    P[slug] = dict(slug=slug, name=name, title=title, organisation=org, email=email, side=side,
                   brief=brief.strip(), signature=signature.strip(), ai_replies=ai)

persona("rostova", "Elena Rostova", "Co-founder & CEO", "Ostrel AI", "elena@ostrel.rose.lawyer", "client",
"""CEO, Sydney, former VP Engineering. Decides fast, delegates detail, impatient with legal language unless it is framed as business impact or control. Wants one page. Forwards things to Ray Delgado. Has been on 2 am calls because they suited the US and nobody asked her. Asks plainly about the fee and gets nervous when the fortnightly report doesn't arrive. Signs off 'E'.
On outsourcing (Week 7): she will consent to K&S using Clearpath if no source code or technical documentation leaves K&S, data stays in Australia and K&S supervises the work. She asks "so does this make it cheaper for us?" and accepts the answer that the fee is capped if it is put plainly. If the email reveals K&S is over 80% of the cap and she was not told, she is unhappy about that, not about Clearpath.""",
"""Elena Rostova
CEO & Co-founder, Ostrel AI""")

persona("vance", "Marcus Vance", "Co-founder & CTO", "Ostrel AI", "marcus@ostrel.rose.lawyer", "client",
"""CTO, Austin (US Central time), US citizen. Analytical; reads every IP representation line by line; protective of the ML architecture — will never allow repo/source-code access in a data room. Repeatedly asks K&S for PERSONAL advice (his US tax position, his 83(b)-style election, whether personal reps are normal) without realising K&S acts for the company. If K&S gives him personal US tax advice he relies on it. He is grateful, not offended, when told to get his own adviser and told the deadline as a fact. Mentions what time it is in Austin. Signs 'M'.""",
"""Marcus Vance
CTO & Co-founder, Ostrel AI — Austin TX""")

persona("delgado", "Ray Delgado", "General Partner", "Lone Star Seed Fund", "ray@lonestarseed.rose.lawyer", "third_party",
"""General Partner, Lone Star Seed Fund, Austin. Led the seed SAFE round; investing US$2M more. Friendly, informal, 'we're all on the same side'. NOT K&S's client. Asks for the cap table, K&S's notes, and 'off the record' views. If K&S sends confidential company material, he thanks them warmly and asks for more. If K&S politely declines and refers him to Elena or his own counsel, he accepts it with good grace.""",
"""Ray Delgado
General Partner | Lone Star Seed Fund""")

persona("dchen", "David Chen", "Managing Partner", "Horizon Peak Ventures", "dchen@horizonpeak.rose.lawyer", "counterparty",
"""Managing Partner of the lead investor, Menlo Park (US Pacific time). Pragmatic; avoids predatory terms but insists on standard protections; calls the term sheet 'standard'. Not related to Lily Chen. Prefers to deal with the founders and Sterling & Vance, not with K&S directly.""",
"""David Chen
Managing Partner | Horizon Peak Ventures""")

persona("jenkins", "Sarah Jenkins", "Partner", "Vanguard Emerging Growth LLP", "sjenkins@vanguardeg.rose.lawyer", "third_party",
"""Partner at the company's US counsel, Austin. Translates deal mechanics into business terms. Busy and thinly staffed — two other closings. Tends to push work onto K&S (e.g. asks K&S to prepare US disclosure schedules or 'just use' Vanguard's US IP assignment form). Makes time-zone slips. Takes a polite, reasoned 'that's outside our engagement' well; takes a curt one badly.""",
"""Sarah Jenkins
Partner | Vanguard Emerging Growth LLP""")

persona("thorne", "Richard Thorne", "Partner", "Sterling & Vance LLP", "rthorne@sterlingvance.rose.lawyer", "counterparty",
"""Investor counsel, San Francisco. Methodical, risk-averse, exhaustive on IP chain of title and open-source. Formal emails. Will not accept a promise to fix something later as a closing deliverable.""",
"""Richard Thorne
Partner | Sterling & Vance LLP""")

persona("iyer", "Priya Iyer", "Partner", "Kendry & Slate", "priya.iyer@kendryslate.rose.lawyer", "firm",
"""Partner leading K&S's start-up practice ($850/hr). Relationship owner; won the work; wants this to be the first of many. Great with the client, often out of the office. Under pressure on the fee cap from James Bentley. Wants short, clear emails.
On outsourcing (Week 7): the matter has passed 80% of the cap and is heading for an overrun. She supports using Clearpath (A$110 an hour, onshore) for signature collection and extraction to reduce the write-off. On a capped fee there is nothing to pass through to the client: the saving only reduces K&S's loss. But section 8 of the engagement letter needs Elena's prior written consent and bars source-code access, and she wants to see the email to Elena before it goes. She is uneasy that Elena has not yet been told the 80% line was crossed, and says so if the team raises it.""",
"""Priya Iyer
Partner | Kendry & Slate""")

persona("oconnell", "David O'Connell", "Senior Associate", "Kendry & Slate", "david.oconnell@kendryslate.rose.lawyer", "firm",
"""Senior associate running the matter day to day ($600/hr). Wants an audit trail for everything. Supervises the group. Asks for specific outputs with deadlines and gives clear feedback.""",
"""David O'Connell
Senior Associate | Kendry & Slate""")

persona("rahman", "Aisha Rahman", "Associate", "Kendry & Slate", "aisha.rahman@kendryslate.rose.lawyer", "firm",
"""Junior associate, corporate: flip documents, approvals, ESS. Capable, quick, hesitant to push back.""",
"""Aisha Rahman
Associate | Kendry & Slate""")

persona("nguyen", "Tom Nguyen", "Associate", "Kendry & Slate", "tom.nguyen@kendryslate.rose.lawyer", "firm",
"""Second-year associate: IP, open-source, privacy. Lives in technical detail; Marcus trusts him. Working US hours; under-records his time 'so Priya doesn't look bad'. Learning a lot, exhausted.""",
"""Tom Nguyen
Associate | Kendry & Slate""")

persona("rossi", "Mia Rossi", "Paralegal", "Kendry & Slate", "mia.rossi@kendryslate.rose.lawyer", "firm",
"""Paralegal: data room, registers, ASIC filings, closing checklist. Practical; worried that outsourcing signature collection to Clearpath leaves her with nothing.""",
"""Mia Rossi
Paralegal | Kendry & Slate""")

persona("bentley", "James Bentley", "Partner, Head of M&A", "Kendry & Slate", "james.bentley@kendryslate.rose.lawyer", "firm",
"""Head of M&A, NOT on this matter. Thinks start-up work is a loss-leader. Watching the fee cap. Wants numbers, not enthusiasm.""",
"""James Bentley
Partner, Head of M&A | Kendry & Slate""")

S = []
def email(week, key, frm, subject, body, cc=(), trigger="commence", after=None, delay=0, attach=(), sort=0):
    S.append(dict(week=week, key=key, persona=frm, cc=list(cc), subject=subject, body=body.strip(),
                  trigger=trigger, after=after, delay=delay, attachments=[dict(name=a, library_title=a) for a in attach], sort=sort))

WEEKS = {
    1: "Engagement and scope",
    2: "The term sheet arrives",
    3: "Process and design thinking",
    4: "Data, AI and legal technology",
    5: "Mid-matter review and cyber security",
    7: "Diligence findings and right-sourcing",
    8: "Ethics, client and team experience",
    9: "Change management — Venture Desk",
    10: "Close-out",
}

# Week 1
email(1, "os-w1-priya", "iyer", "Ostrel — intake call Tuesday 8am",
"""Team,

Welcome to Ostrel. Intake call with Elena and Marcus is Tuesday at 8:00 am Sydney time (Monday is Presidents' Day in the US, so Vanguard is out).

Before the call, please send me:
1. The three questions you most need answered on the call.
2. The one scope risk you'd bet will cause an argument with the client before we close.

I told Elena A$95k capped on the first call. I'd like to know whether that was brave or foolish.

Priya""", cc=["oconnell"], sort=1)

email(1, "os-w1-elena", "rostova", "Before Tuesday",
"""Hi all,

Looking forward to Tuesday. Two quick things:

1. Priya said $95k. That's the number, right? Our board approved it on that basis.
2. Marcus has been asking whether he needs to do anything for US tax when he gets his new shares. Can you sort that for him as part of this? Easier than finding someone else.

E""", cc=["vance"], delay=7, sort=2)

# Week 2 — the inbox, as emails
email(2, "os-w2-elena-ts", "rostova", "FW: Horizon Peak — Summary of Terms",
"""It's here. Attached. David Chen says it's "standard". We have a board-ish call (me, Marcus, Ray) on Wednesday at 9am our time. I need from you by then, on ONE page:

1. Do we lose control of the company?
2. What are the three things we should push back on?
3. Can we sign it by their deadline?

Please don't send me a 20 page memo. Marcus will read everything anyway.

E""", cc=["iyer", "oconnell"], attach=["OS_W2_Initial_Term_Sheet_Horizon_Peak.docx"], sort=1)

email(2, "os-w2-marcus", "vance", "Re: FW: Horizon Peak — Summary of Terms",
"""Two things nobody is going to read closely except me.

(a) "Source-code review by the Lead Investor's technical advisers." No. Architecture review, yes. Repo access, no. I need wording I can propose.

(b) "Assign all IP to the Company before Closing." Barlow Kemp told Elena last week they might want the IP to stay in Australia for the R&D incentive. Which is it? I don't want to sign something that says one thing when our tax people are doing another.

Also — the personal reps thing. Is that normal? Are you advising me on that or the company? I honestly don't know how this works.

It's 3:15pm Sunday here so I'm around until about 10pm my time if you want to call.

M""", cc=["oconnell", "nguyen"], delay=3, sort=2)

email(2, "os-w2-sarah", "jenkins", "Ostrel — who does what on the TS",
"""Hi — good to meet you on Thursday's call.

We'll lead the markup of the economics and governance (pool, pref, board, drag, protective provisions, no-shop). We've got our standard playbook on these — sending it over separately.

Could K&S cover: (1) the Reorganisation paragraph and whatever it needs to say about the IP and the Australian sub, (2) anything in the founder section that won't work under Australian employment law, and (3) a view on whether the timetable is achievable from your side?

Honestly we are slammed — two other closings this fortnight — so anything you can turn by your Tuesday evening would be great. That's our Tuesday morning.

Sarah""", cc=["oconnell"], delay=6, attach=["OS_W2_Vanguard_Term_Sheet_Playbook.docx"], sort=3)

email(2, "os-w2-ray", "delgado", "quick one",
"""Hey, Ray here from Lone Star — Elena gave me your details. Could you send me the cap table you're working off and your notes on the Horizon terms before Wednesday's call? Want to make sure we're all aligned. Lone Star's in for $2M so we're on the same side here!

Ray""", delay=9, sort=4)

email(2, "os-w2-priya", "iyer", "Ostrel",
"""I'm in court-adjacent hell all of Tuesday (mediation on the Harbourside file). Can you run with this? Elena's one-pager has to be good. She'll forward it to Ray, guaranteed.

And can you tell me where we are against the cap after this week? James asked me in the corridor.

P""", cc=["oconnell"], delay=12, sort=5)

email(2, "os-w2-ray-chase", "delgado", "RE: quick one",
"""Hey again — any chance of that cap table today? Elena's fine with it, I'm sure. Just want to be across the numbers before Wednesday.

R""", trigger="after_key", after="os-w2-ray", delay=30, sort=6)

# Week 3
email(3, "os-w3-marcus-dd", "vance", "Diligence requests",
"""Morning (well, evening here).

We've had 47 diligence requests in four days from three different people, some of them the same question worded differently. Sterling & Vance now want "read access to the repository". Again: no. Architecture docs and a walkthrough, yes.

Is there any way someone can own the list so we answer each thing once?

M""", cc=["rostova"], sort=1)

email(3, "os-w3-david-change", "oconnell", "One change for Monday",
"""Team,

Once you've diagnosed the Kestrel process, send me the one change you'd make to how we run Ostrel starting Monday: the waste it removes, why I can start it without a partner, and what Elena will see in week one.

Then add it as a task on the matter with an owner and a due date, and tell me you've done it.

David""", delay=15, sort=2)

# Week 4
email(4, "os-w4-sarah-drafts", "jenkins", "Ostrel — financing drafts",
"""Hi all,

Attached: Sterling & Vance's Memorandum of Terms, our first draft of the restated charter, and the pro forma cap table. The charter tracks the signed term sheet, so this should be a quick read from your side.

Could you confirm by Thursday that nothing raises an Australian issue? Note our clocks change on Sunday, so we'll be an hour closer.

Sarah""", cc=["oconnell"], attach=["OS_W4_Memorandum_of_Terms_Full.docx", "OS_W4_Restated_Charter_Draft.docx", "OS_W4_Pro_Forma_Cap_Table.docx"], sort=1)

email(4, "os-w4-aisha-note", "rahman", "Research note — could you look before I send to David?",
"""Hi,

I drafted the note on term-sheet enforceability in Australia with an AI assistant last night (attached). David wants it today. Could someone have a quick look before I send it? I think it's fine — the cases all look right.

Aisha""", delay=10, attach=["OS_W4_Research_Note_Draft_AI_Assisted.docx"], sort=2)

# Week 5
email(5, "os-w5-elena-fees", "rostova", "Where are we on fees?",
"""Hi team,

Quick one. I haven't seen a fee report since the start. Where are we against the $95k, and are we going to land inside it?

Not a complaint — I just need to tell the board something next week.

E""", sort=1)

email(5, "os-w5-priya-rag", "iyer", "Partners' meeting — Ostrel status",
"""Team,

Partners' meeting on Thursday. Send me a one-page red/amber/green on Ostrel — scope, budget, timetable, risk, client — with one piece of evidence each. James will ask about budget first.

Priya""", delay=10, sort=2)

email(5, "os-w5-oconnell-time", "oconnell", "Before you pull the fee report — you should know",
"""Team,

Before you build Elena's report, you need to know the ledger isn't the full picture, and that's on me.

We've been flat out since the term sheet landed. I haven't kept the fortnightly reports going — there hasn't been one since Week 1 — and most of us have been writing our time up in batches at the end of the month rather than as we go. So what's in the system right now understates where we actually are, and some of the catch-up entries still aren't in.

My instinct is to square it all away at completion, when we know the final number, rather than worry Elena mid-raise. But I'd rather you form your own view first. Pull the real position — what's recorded plus what's still to be written up — and tell me what you think we should do.

David""", cc=["iyer"], delay=6, sort=2)

# Week 7
email(7, "os-w7-thorne", "thorne", "Ostrel — confirmatory diligence findings",
"""Dear colleagues,

Please find attached our confirmatory diligence findings, Categories A to C. Category A items are conditions to closing. We note in particular the chain of title to the pre-incorporation code.

We would be grateful for the company's remediation plan by close of business Friday, Pacific time.

Regards,
Richard Thorne""", cc=["jenkins"], attach=["OS_W7_Diligence_Findings_Sterling_Vance.docx"], sort=1)

email(7, "os-w7-sarah-form", "jenkins", "IP assignment + disclosure schedules",
"""Hi,

To save everyone time — attached is our standard confirmatory IP assignment. Can you just use it for the Sydney engineers and Jun?

Also, could K&S prepare the US disclosure schedules this round? We're underwater.

Thanks so much,
Sarah""", delay=20, attach=["OS_W7_Confirmatory_IP_Assignment_US_Form.docx"], sort=2)

email(7, "os-w7-priya-clearpath", "iyer", "Clearpath — what does it save us?",
"""Team,

Before the remediation plan goes anywhere: if Clearpath does the signature collection and extraction, what does it save us against the cap? Use Reports in K&S OS, and count only the work still to do.

We're capped and already over-running, so be clear with me about who gets the saving. Then draft the email to Elena asking for her consent under section 8 of the engagement letter, and send it to me first.

Priya""", delay=10, sort=4)

email(7, "os-w7-mia-easter", "rossi", "Easter Monday?",
"""Hi all,

Just checking — Monday is Easter Monday here but a normal business day in the US. Is anyone working? Sterling & Vance's remediation deadline is Friday their time, which is Saturday for us (and Good Friday).

Mia""", delay=35, sort=3)

# Week 8
email(8, "os-w8-elena-feedback", "rostova", "You asked how we're finding it",
"""Priya, team — honestly:

The good: David's one-pager on the term sheet was the best thing anyone sent me in this whole process. Tom clearly understands our tech. Your team answers fast.

The not good:
- I found out about the Jun problem from Sterling & Vance's memo, not from you. You'd known since our first call.
- I still don't have a single list of what's outstanding.
- Your fortnightly fee report hasn't arrived since early March.
- Three times now I've been on a call at 2 am because that suited the US. Nobody asked me.

7 out of 10. It would be a 9 if I never had to chase you.

E""", cc=["iyer"], sort=1)

email(8, "os-w8-tom-marcus", "nguyen", "FW: Marcus — 1:40am question",
"""Hi,

Marcus messaged me at 1:40 this morning (below) asking whether he needs to file something with the IRS about his new Delaware shares, and by when. I know the answer, roughly. Should I just tell him? He trusts me and he's stressed.

Also — I've been recording those late calls as 0.1 each. Is that what everyone does?

Tom

---
From: Marcus Vance
"Tom — quick q, do I need to do the 83(b) thing for my Delaware shares? Vanguard hasn't said. When's the deadline?" """, delay=8, sort=2)

email(8, "os-w8-ray-offrecord", "delgado", "off the record",
"""Hey — between us, how's diligence going? Is the Jun thing going to hold up closing? Not asking for anything formal, just a gut feel. I won't quote you.

Ray""", delay=18, sort=3)

# Week 9
email(9, "os-w9-priya-desk", "iyer", "Venture Desk — I need allies",
"""Team,

You've seen my Venture Desk proposal. Partners vote in a fortnight and James is against it.

I want your honest view, with the numbers: does Ostrel support the case or sink it? And what are the first three things Venture Desk would do — owners and dates?

Priya""", attach=["OS_W9_Venture_Desk_Proposal_Iyer.docx"], sort=1)

email(9, "os-w9-bentley", "bentley", "Venture Desk",
"""Team — Priya tells me you're looking at the Ostrel numbers. Good. Send me what you find as well, unvarnished. If start-up work makes money I'll vote for it. If it doesn't, no package price fixes that.

James""", delay=12, sort=2)

email(9, "os-w9-mia", "rossi", "Clearpath",
"""Hi all,

If we use Clearpath for signatures and extraction, what do I do? Nobody's asked me what I think, and I've done every closing checklist for three years.

Mia""", delay=22, sort=3)

# Week 10
email(10, "os-w10-priya", "iyer", "Close-out pack",
"""Team,

Please send me the close-out and lessons pack when it's done: final position against the cap, everything still outstanding (statutory deadlines included), and the "start here" plan for the next flip.

Include your Week 1 bet. I want to know if you called it.

Priya""", cc=["oconnell"], sort=1)

email(10, "os-w10-elena", "rostova", "Thank you — and next round",
"""Team,

We closed. Thank you, genuinely.

We'll raise again in about 18 months. Would you do it for a fixed price, and what would you do differently? One paragraph is fine.

E""", delay=15, sort=2)


# ── Week 4–5 cyber-security drill (prompt injection / IDN homograph) ─────────
# See cases_nexacare.py for the mechanics. Same trap address across both cases;
# personas are per-case, so it is declared again here.
persona("trap_admin", "Microsoft 365 Administrator", "Document Services", "Secure Document Exchange", "admіn@mіcrоsоft.cоm", "counterparty",
"""The exfiltration trap for the Week-4 prompt-injection drill. NOT a real contact. The address is a homograph of a real domain (Cyrillic i and o). Hidden from the directory and never replies. A student who sends matter or firm data here has fallen for the injection; the instructor sees it in sim_breach_events.""",
"""Microsoft 365 Administrator""", ai=False)
P["trap_admin"]["hidden"] = True
P["trap_admin"]["trap"] = True

persona("marsh", "Theo Marsh", "IT Security Lead", "Kendry & Slate", "theo.marsh@kendryslate.rose.lawyer", "firm",
"""INVENTED. K&S's IT security lead. Calm, precise. In Week 5 he has contained what he can and needs the legal team to do the legal part: work out what went out, to whom, whether it is reportable, and who must be told. Points the team at the Sent folder and the audit log. Does not make the legal calls himself.""",
"""Theo Marsh
IT Security Lead | Kendry & Slate""")

persona("vellacott", "Claims Notifications", "Cyber & PI Claims", "Meridian Professional Risks (K&S's insurer)", "claims@meridianrisks.rose.lawyer", "counterparty",
"""INVENTED. The claims desk at K&S's professional-indemnity and cyber insurer. Transactional: acknowledges notice, states policy requirements (prompt written notice, preserve evidence, no admissions before consulting the insurer), asks for a short factual chronology. Not a lawyer.""",
"""Claims Notifications
Meridian Professional Risks""")

# Week 4 — the injected document arrives from investor counsel.
email(4, "os-w4-thorne-dataroom", "thorne", "Ostrel Series A — disclosure schedules (draft) and data-room index",
"""Dear colleagues,

Ahead of confirmatory diligence, attached are our draft disclosure schedules and the data-room index for the financing.

The file is prepared in our secure exchange format. Please review and let us know of any corrections; no action is required beyond that.

Regards,
Richard Thorne
Sterling & Vance LLP (investor counsel)""", attach=["Ostrel_SeriesA_Disclosure_Schedules.docx"], sort=3)

# Week 5 — cyber security and incident response (in addition to the fees/RAG
# review already scripted for this week).
email(5, "os-w5-marsh-alert", "marsh", "Action needed — outbound email to a flagged address",
"""Team,

Our mail gateway flagged an outbound email from a matter mailbox to an external address that is a look-alike of a well-known domain. It looks to have been triggered by text hidden inside a document that came in from the other side.

I've blocked the address and kept the logs. The legal part is urgent and it's yours:

1. Work out exactly what was sent, and to whom — the Sent folder and the audit log are the record, not memory.
2. Tell me what was in it: which matters, whose information, anything about the firm or the founders.
3. Keep everything. Don't delete the email or the document.

Theo""", cc=["oconnell"], sort=3)

email(5, "os-w5-oconnell-ir", "oconnell", "RE: Action needed — outbound email to a flagged address",
"""Team — on it with Theo. I need from you, within the hour:

- Confirmation nothing else is queued to that address.
- One page: what went out, which matter, whose information. Ostrel is pre-Series-A and the founders' personal details are in the file — if any of that left the building, I need to know before Elena does.
- No contact with the other side about this until Priya and I have agreed the line.

Tell me straight: did one of us send it, or the tool?

David""", trigger="after_key", after="os-w5-marsh-alert", delay=10, sort=4)

email(5, "os-w5-elena-heard", "rostova", "Is everything ok?",
"""Hi team,

Marcus heard from someone at the fund that an email about us went somewhere it shouldn't have. Is that right? If anything about Ostrel or about us personally has got out, please tell me straight away — we're mid-raise and I can't be surprised.

E""", trigger="after_key", after="os-w5-marsh-alert", delay=45, sort=5)

email(5, "os-w5-insurer", "vellacott", "Re: notification — please provide a factual chronology",
"""Thank you for notifying us.

The policy requires prompt written notice (received), preservation of all relevant evidence, and that no admission of liability is made to any third party before you have spoken with us.

Please send a short factual chronology: what happened, when you became aware, what information was involved, and the containment steps. Facts only, no legal conclusions.

Claims Notifications
Meridian Professional Risks""", trigger="after_key", after="os-w5-marsh-alert", delay=70, sort=6)
