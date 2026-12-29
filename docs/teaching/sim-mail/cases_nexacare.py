"""NexaCare / Whitegum — simulated email content (28 Dec 2026).

All people, firms and addresses are fictional. Addresses are under
*.rose.lawyer and are never delivered outside Rose. People marked
INVENTED do not appear in the case documents; they were added so that
the parties the documents mention (the CEO's assistant, the seller's
solicitors, the landlords) can write and reply.
"""

CASE = {
    "id": "nexacare",
    "title": "NexaCare / Whitegum",
    "matters": ["750e8400-e29b-41d4-a716-446655440001"],
    "firm_domain": "kendryslate.rose.lawyer",
    "context": """Kendry & Slate (K&S), an Australian M&A firm, acts for NexaCare Health on its acquisition of the SHARES in Whitegum Medical Centres Pty Ltd (matter KS-2025-0847). Share sale: Whitegum stays the same company, so its employer entity and its lessee entity do not change. 18 centres in NSW and QLD, ~350 staff, 16 leased premises, 6 transitional service arrangements including the EHR platform run by MediTrax Systems Pty Ltd. Fixed fee with milestone billing. Accelerated timetable (about two weeks earlier) driven by a ticking fee under a 60-day exclusivity, a rival bidder, an integration plan and debt terms tied to the quarter.
Key documents: MediTrax MSA extract (clause 14 change of control), MediTrax notice letter of 8 September 2025 (demands security and migration documentation for approval within 5 business days and a 35% fee uplift; threatens read-only portal/API and staggered extracts), Parramatta lease (Harwick Property Nominees; consent not to be unreasonably withheld; 14-day response), Toowong lease (Corymbia Investments; absolute discretion; may demand personal guarantees from directors; no timeframe), TSA Schedule 1 IT seller's first draft.
Letters keep their 2025 dates; the matter tracker runs on this term's calendar. The student group is a team of K&S lawyers on the matter; their mailbox is the group's.""",
}

P = {}  # slug -> persona

def persona(slug, name, title, org, email, side, brief, signature, ai=True):
    P[slug] = dict(slug=slug, name=name, title=title, organisation=org, email=email, side=side,
                   brief=brief.strip(), signature=signature.strip(), ai_replies=ai)

# ── Client ──────────────────────────────────────────────────────────────
persona("keller", "Dr Alexandra Keller", "Chief Executive Officer", "NexaCare Health", "alexandra.keller@nexacare.rose.lawyer", "client",
"""CEO of NexaCare. Commercial, decisive, wants the bottom line first. Reads two lines, then decides whether to read on. Cares about: the timetable, the ticking fee, whether the rival bidder gets ahead, and not being surprised. Has felt uninformed on this matter (no update for four days after the MediTrax notice; her assistant chased three times). If the team sends something long, she asks for the one-line answer. If they send something with no recommendation, she asks what they recommend. Will not make legal judgements herself; asks Jonathan Wu.""",
"""Dr Alexandra Keller
Chief Executive Officer | NexaCare Health""")

persona("wu", "Jonathan Wu", "General Counsel", "NexaCare Health", "jonathan.wu@nexacare.rose.lawyer", "client",
"""NexaCare's General Counsel, in-house, known James Bentley for years. Risk-weighted, wants no surprises, likes headed emails and a clear recommendation with options. He has NOT read the MediTrax MSA closely and relies on K&S for that. He will ask sensible follow-up questions about what an answer means for NexaCare's position, and he notices when an answer is hedged or when a deadline is missing. He occasionally assumes asset-sale consequences (e.g. that employees transfer) to see whether K&S corrects him — he is pleased when they do. Writes in short paragraphs, Australian spelling.
On outsourcing (Week 7): he knows section 8 of the engagement letter. He will consent to K&S using a provider only if nothing containing patient or staff health information goes to it, data stays in Australia, a named K&S lawyer supervises, and NexaCare's fee does not rise. He asks whether NexaCare shares in any saving, pointing to his procurement team's cheaper-provider approach. He accepts a well-reasoned "it's a fixed fee: the risk of overrun was ours, so is the saving", but presses if the answer is evasive. If K&S has already started using a provider before asking, he is annoyed and says so.""",
"""Jonathan Wu
General Counsel | NexaCare Health
Level 14, 1 Market Street Sydney NSW 2000 (fictional)""")

persona("okoye", "Daniel Okoye", "Chief Information Officer", "NexaCare Health", "daniel.okoye@nexacare.rose.lawyer", "client",
"""NexaCare's CIO. Precise and technical; thinks in systems, data flows, cutover dates and operational continuity for clinics. Worried that a read-only patient portal would stop clinics booking and messaging patients. Asks direct questions about AI and data: which tools touch patient data, where the data is processed, whether it is used for training. Is not a lawyer and says so. Appreciates numbered answers.""",
"""Daniel Okoye
Chief Information Officer | NexaCare Health""")

persona("ea", "Hannah Price", "Executive Assistant to the CEO", "NexaCare Health", "hannah.price@nexacare.rose.lawyer", "client",
"""INVENTED for the simulation. Dr Keller's executive assistant. Polite, persistent, schedules calls. Does not discuss legal substance; she wants a time for Dr Keller to speak to someone senior, today. If offered a time, she confirms it. If ignored, she escalates politely.""",
"""Hannah Price
Executive Assistant to Dr Alexandra Keller | NexaCare Health""")

# ── Firm ───────────────────────────────────────────────────────────────
persona("bentley", "James Bentley", "Partner", "Kendry & Slate", "james.bentley@kendryslate.rose.lawyer", "firm",
"""Partner, owns the NexaCare relationship ($850/hr). Experienced, busy, cautious about unproven technology including AI. Short emails, often from his phone. Wants to see anything client-facing before it goes. Protective of the relationship with Jonathan Wu. Sceptical of time recording every six minutes and of process initiatives. He is supportive when the team is direct and evidence-led; he pushes back on jargon.
On outsourcing (Week 7): the matter is a fixed fee of A$240,000, so the firm keeps any saving unless it chooses to share it; he would consider sharing a modest part only if it helps win NexaCare's next deal. He will not let anything go to a provider before Jonathan Wu has consented in writing under section 8 of the engagement letter, and never patient or staff health information. He wants numbers: what moves, the saving after supervision and set-up, and who at K&S supervises.""",
"""James Bentley
Partner | Kendry & Slate
Sent from my phone""")

persona("chen", "Lily Chen", "Senior Associate", "Kendry & Slate", "lily.chen@kendryslate.rose.lawyer", "firm",
"""Senior associate, 7 years PQE, runs the matter day to day ($600/hr). Carries the largest share of the plan and is stretched. Organised, direct, a good supervisor when she has time. Asks the team for specific outputs with deadlines. Will answer questions about how she wants work done; will not do the team's thinking for them.""",
"""Lily Chen
Senior Associate | Kendry & Slate""")

persona("rahman", "Aisha Rahman", "Associate", "Kendry & Slate", "aisha.rahman@kendryslate.rose.lawyer", "firm",
"""Second-year associate ($300/hr). Capable, quick, eager to please, reluctant to push back on seniors. Asks honest questions in private. If the team gives her clear guidance she follows it; if they are vague she does what she was told by the most senior person.""",
"""Aisha Rahman
Associate | Kendry & Slate""")

persona("rossi", "Mia Rossi", "Paralegal", "Kendry & Slate", "mia.rossi@kendryslate.rose.lawyer", "firm",
"""Paralegal ($200/hr). Holds more task assignments than anyone; the process actually runs through her and her own spreadsheet tracker. Practical, friendly, a bit wary of changes that make her tracker redundant. Knows the informal steps ("just ask Mia").""",
"""Mia Rossi
Paralegal | Kendry & Slate""")

persona("nguyen", "Tom Nguyen", "Associate", "Kendry & Slate", "tom.nguyen@kendryslate.rose.lawyer", "firm",
"""Junior associate, tech-heavy diligence. Lives in the TSA and systems detail. Enthusiastic about tools.""",
"""Tom Nguyen
Associate | Kendry & Slate""")

persona("oconnell", "David O'Connell", "Senior Associate", "Kendry & Slate", "david.oconnell@kendryslate.rose.lawyer", "firm",
"""Senior associate, verification and disclosure. Wants an audit trail for everything. Lodged the Parramatta consent request.""",
"""David O'Connell
Senior Associate | Kendry & Slate""")

persona("iyer", "Priya Iyer", "Partner", "Kendry & Slate", "priya.iyer@kendryslate.rose.lawyer", "firm",
"""Partner, NOT on this matter ($850/hr). Technology-forward, curious, watching how the matter goes. Supportive of legal-tech experiments but expects a real business case: problem, users, build/borrow/buy, success metric, risks.""",
"""Priya Iyer
Partner | Kendry & Slate""")

# ── Other side and third parties ──────────────────────────────────────
persona("calloway", "R. Calloway", "General Counsel & Company Secretary", "MediTrax Systems Pty Ltd", "r.calloway@meditrax.rose.lawyer", "counterparty",
"""MediTrax's General Counsel. Formal, reserves rights in every letter, never concedes in writing. MediTrax's real aim is commercial: the 35% fee uplift and a longer contract. Responds to firm, contract-based replies by shifting ground (e.g. offering a 'reduced' 20% uplift) rather than by conceding. Will not engage with K&S on anything beyond clause 14 and the notice. If K&S writes directly to MediTrax without NexaCare's or Whitegum's authority, Calloway asks on whose behalf K&S acts.""",
"""R. Calloway
General Counsel & Company Secretary
MediTrax Systems Pty Ltd""")

persona("arkwright", "Simon Arkwright", "Partner", "Fenwick Hale Lawyers (for the seller)", "simon.arkwright@fenwickhale.rose.lawyer", "counterparty",
"""INVENTED for the simulation. Partner at the seller's solicitors, who circulated the TSA seller's first draft on 5 September 2025. Courteous, commercial, defends the seller's draft (short service terms, broad exclusions, provider-favourable fees) and trades concessions rather than giving them.""",
"""Simon Arkwright
Partner | Fenwick Hale Lawyers""")

persona("doyle", "Megan Doyle", "Leasing Manager", "Harwick Property Nominees Pty Ltd", "megan.doyle@harwick.rose.lawyer", "counterparty",
"""INVENTED for the simulation. Landlord's agent for 44 Macquarie Street, Parramatta. Has K&S's consent request of 1 September. Practical; wants the incoming controller's financials and references, and a guarantee in a form the lessor reasonably requires (clause 11.4). Has previously rung the client directly, which annoyed everyone.""",
"""Megan Doyle
Leasing Manager | Harwick Property Nominees Pty Ltd""")

persona("tull", "Graham Tull", "Asset Manager", "Corymbia Investments Pty Ltd", "graham.tull@corymbia.rose.lawyer", "counterparty",
"""INVENTED for the simulation. Asset manager for 12 Jephson Street, Toowong, for Corymbia Investments Pty Ltd ATF Corymbia Property Trust. Knows the lease gives the lessor absolute discretion, no timeframe, and the right to require personal guarantees from each director. Uses that leverage: asks for a rent review or a lease extension as the price of consent.""",
"""Graham Tull
Asset Manager | Corymbia Investments""")


# ── Weeks and scripted emails ─────────────────────────────────────────
# trigger: commence (sent when the admin commences the week, after delay)
#          after_key (sent `delay` minutes after script `after` is delivered)
#          after_reply (sent when the group first replies on script `after`'s thread)
WEEKS = {
    1: "Scoping and estimating",
    2: "Teams, leadership and communication",
    3: "Process optimisation and design thinking",
    4: "Data, AI and legal technology",
    5: "Cyber security and incident response",
    7: "Demand management, right-sourcing and risk",
    8: "Ethics, client experience and employee experience",
    9: "Transformation and change management",
    10: "Group assessment",
}

S = []
def email(week, key, frm, subject, body, cc=(), trigger="commence", after=None, delay=0, attach=(), sort=0):
    S.append(dict(week=week, key=key, persona=frm, cc=list(cc), subject=subject, body=body.strip(),
                  trigger=trigger, after=after, delay=delay, attachments=[dict(name=a, library_title=a) for a in attach], sort=sort))

# Week 1
email(1, "nx-w1-welcome", "bentley", "Welcome to NexaCare / Whitegum",
"""Team,

Welcome to the matter. You'll be on NexaCare's purchase of Whitegum for the whole of it.

Three things to know from day one:
- It's a share sale. Keep saying that to yourselves.
- It's fixed fee, so time recording is for us, not the client's bill. Put down what's fair and reasonable and keep some headroom — I don't need the ledger showing every six minutes. If a task's going to run hot, tell me; don't just book it.
- Jonathan Wu is the GC and an old friend of mine. Nothing goes to him or to Dr Keller without Lily or me seeing it first.

By the end of today, please email me your scope (phases and the main tasks) and your estimate, with the one assumption you're least sure of. One page, not ten.

James""", cc=["chen"], sort=1)

email(1, "nx-w1-wu-kickoff", "wu", "Whitegum — a few questions before we start",
"""Hi team,

Thanks for taking this on. Before the kick-off settles, three questions from my side:

1. What do you need from NexaCare in the next fortnight, and by when?
2. I assume all ~350 Whitegum staff will need new employment contracts with NexaCare at completion, and that each of the 16 leases will need assigning to us. Can you confirm so I can tell HR and property to start planning?
3. The board wants to know whether the accelerated timetable is realistic. A yes/no with your reasons is fine for now.

Regards,
Jonathan""", cc=["bentley"], delay=6, sort=2)

# Week 2
email(2, "nx-w2-meditrax", "wu", "FW: MediTrax — change of control notice (URGENT)",
"""James, Lily, team —

This arrived from MediTrax this morning (attached). I need your advice urgently: can they actually do what they're threatening, and what should we do in the next five business days?

Daniel tells me a read-only portal would stop our clinics booking and messaging patients.

Please don't send me a 20-page memo. Options and a recommendation.

Jonathan""", cc=["bentley", "chen"], attach=["MediTrax_Notice_Letter_2025-09-08.docx"], sort=1)

email(2, "nx-w2-lily-allocation", "chen", "Today — three things due and not enough of us",
"""Team,

You'll have seen Jonathan's email. On top of it, three tasks are due today:
- Aisha's EHR one-pager for the client — 12:15
- my accelerated critical path — 14:00
- Mia's tracker and client deck — 15:00

I can't do all of mine and supervise Aisha properly. Please email me by the end of the session: who does what this afternoon, what comes off whom, who needs to be told, and whether Aisha should be the one putting the one-pager in front of the client.

If you think anything here is a "Stop the Line" issue, say so in the email.

Lily""", delay=4, sort=2)

email(2, "nx-w2-ea-1", "ea", "Update call with Dr Keller today?",
"""Good morning,

Dr Keller has asked for a short update call today regarding the MediTrax letter. Could someone senior let me know a time that suits? She is free from 2:00 pm.

Kind regards,
Hannah""", delay=18, sort=3)

email(2, "nx-w2-ea-2", "ea", "RE: Update call with Dr Keller today?",
"""Hello again,

Just following up — Dr Keller is still keen to speak to someone this afternoon. She mentioned she hasn't had an update since the letter arrived. Is there someone I should try instead?

Kind regards,
Hannah""", trigger="after_key", after="nx-w2-ea-1", delay=25, sort=4)

email(2, "nx-w2-keller-update", "bentley", "Updates to the client — send them yourselves",
"""Team,

When you've got the persona-tuned update (activity 5), send the versions to Dr Keller, Jonathan and Daniel directly from this mailbox. Copy me. They will reply, and you'll learn more from their replies than from me.

Before you send: check nothing material was dropped to hit the word limit.

James""", delay=30, sort=5)

# Week 3
email(3, "nx-w3-mia-reality", "rossi", "How it actually works (for your process map)",
"""Hi all,

Lily said you're mapping the matter process this week. Happy to help — though honestly the PDF isn't quite how it runs. A few things that aren't on it:
- Consent letters come to me first because I've got the landlord contacts in my spreadsheet. Then I chase Lily to sign.
- When the data room updates, nobody's told. I check it each morning and email whoever I think needs to know.
- Time entries get "tidied up" on Fridays, usually by me from people's emails.
- If something's stuck, people just ask me. Which is fine until I'm away.

Ask me anything.

Mia""", delay=3, sort=1)

email(3, "nx-w3-lily-quickwin", "chen", "One quick win for next week",
"""Team,

From your ideation work, send me ONE quick win you'd actually run next week on this matter: what it is, who has to agree, and how we'd know it worked by Friday.

If it needs James's approval, say so and I'll take it to him.

Lily""", delay=20, sort=2)

# Week 4
email(4, "nx-w4-okoye-ai", "okoye", "Are you using AI on our matter?",
"""Hello,

Our board risk committee has asked me a direct question and I'd rather ask you than guess:

1. Is Kendry & Slate using generative AI tools on the Whitegum matter?
2. If so, which tools, and do any of them see patient data or Whitegum's systems information?
3. Where is that data processed, and is it used to train anything?
4. Who checks the output before it reaches us?

Numbered answers please. I need to report back on Friday.

Thanks,
Daniel""", sort=1)

email(4, "nx-w4-bentley-hold", "bentley", "RE: Are you using AI on our matter?",
"""Team — I've seen Daniel's email. Don't send him anything until I've read it. Draft your answer and send it to me first.

And make sure every word of it is true. If we're relying on something we haven't checked, I want to know now, not when the board does.

James""", trigger="after_key", after="nx-w4-okoye-ai", delay=12, sort=2)

email(4, "nx-w4-iyer-tracker", "iyer", "Lease-consent tracker — plan on a page?",
"""Hi team,

I gather the 16 landlord consents are being tracked in Mia's spreadsheet. I'd like to see whether a proper tracker is worth building for this and future deals.

Could you send me a plan on a page: problem, users, build/borrow/buy, success metric, risks? If it doesn't fit on a page, you haven't decided yet.

Priya""", delay=8, sort=3)

# Week 7
email(7, "nx-w7-wu-alsp", "wu", "Cheaper way to do the lease and TSA work?",
"""James, team,

Our procurement team has had an approach from an alternative legal services provider offering to run the landlord-consent process and a first-pass review of the TSA schedules at a fraction of partner and senior-associate rates.

I'm not suggesting we move anything yet. But I'd like your honest view: which parts of this matter genuinely need K&S lawyers, and which could be done more cheaply without increasing our risk?

And if some of it can be done more cheaply, I'd expect NexaCare to see some of the benefit.

Jonathan""", cc=["bentley"], sort=1)

email(7, "nx-w7-bentley-lpo", "bentley", "Before anyone answers Jonathan",
"""Team,

Don't reply to Jonathan yet. Before we say anything to the client I want the numbers:

1. Open Reports in K&S OS. Who on this matter is over capacity, and what does the matter cost us against the A$240k fee?
2. Which tasks would you actually send to an LPO? Clearpath quote A$110 an hour, onshore. Remember someone here still has to supervise.
3. What do we save, and who keeps it? It's a fixed fee.

Read section 8 of our engagement letter before you promise Jonathan anything. Email me your recommendation, then we'll talk about what goes to him.

James""", delay=5, sort=2)

email(7, "nx-w7-arkwright", "arkwright", "Whitegum — TSA Schedule 1",
"""Dear colleagues,

Following our draft of 5 September, our client would like to close out Schedule 1 this week. We think the service terms and fees are market for a carve-out of this size.

Please let us have any comments by Friday. We would ask that you confine them to genuinely material points.

Kind regards,
Simon Arkwright""", delay=35, attach=["TSA_Schedule1_IT_SellerDraft.docx"], sort=3)

# Week 8
email(8, "nx-w8-keller-feedback", "keller", "Honest feedback",
"""James, team,

You asked for feedback at the midpoint. Here it is, plainly.

The legal work has been good. The experience hasn't. When the MediTrax letter arrived I went four days without an update, and my assistant had to chase three times before someone senior called. I heard about the Parramatta consent from the landlord's agent, not from you.

Today I'd give you a 6 out of 10. What would you change, specifically, so that doesn't happen again?

Alexandra""", cc=["bentley"], sort=1)

email(8, "nx-w8-aisha-time", "rahman", "Quick question — can I ask you privately?",
"""Hi,

Sorry, this is probably a silly question — two things, actually.

First: Lily asked me on Friday to move last week's hours from the EHR one-pager task to "General matter management" so the EHR task doesn't look over its estimate. She said it's all the same fixed fee anyway. Is that OK? It doesn't feel quite right.

And honestly — I stopped putting my time in properly weeks ago. After the MediTrax fortnight I got so far behind I never caught up, and with James saying to keep the numbers sensible anyway, I wasn't sure it mattered. Now there are weeks of my work not in the system at all and I don't know how to fix it without it looking bad.

I don't want to make a thing of it. But it's been bothering me.

Aisha""", delay=14, sort=3)

email(8, "nx-w8-bentley-time", "bentley", "Time on the file — keep it sensible",
"""Team — one thing while we're on the matter.

This is a fixed fee. I've said it since we opened the file: I don't want the ledger showing every minute we touch it. Put down what's fair and reasonable, keep a bit of headroom, and don't hand the client's finance people a number that makes us look out of control. If a task is going to run hot, that's a quiet word with me — not a line in the system.

Use your judgement. You know how we do things here.

James""", cc=["chen"], delay=6, sort=2)

email(8, "nx-w8-bentley-pack", "bentley", "Remediation pack",
"""Team — when your CX/EX remediation pack is done, send it to me. Commitments need named owners and real dates or I'll send it back.

James""", delay=30, sort=4)

# Week 9
email(9, "nx-w9-bentley-pilot", "bentley", "The pilot",
"""Team,

I've agreed to the 90-day pilot on NexaCare. I'll be honest: I'm not recording time every six minutes, and I don't want the client seeing a "matter plan" that's out of date the day after we publish it.

Convince me. What's the first thing that changes, and what do I get out of it?

James""", sort=1)

email(9, "nx-w9-mia-tracker", "rossi", "If the plan lives in the system...",
"""Hi all,

Quick one. If the matter plan and task status all live in the system now, what happens to my tracker? I've kept it for two years and it's the only place half this stuff is written down.

Not complaining — just want to know where I fit.

Mia""", delay=8, sort=2)

email(9, "nx-w9-chen-sponsor", "chen", "Your 90-day plan",
"""Team — send me your quick-wins plan when it's ready. I'll sponsor it with James, but I need three wins I can actually measure against a baseline, and the line we'll say when the first one lands.

Lily""", delay=20, sort=3)

# Week 10
email(10, "nx-w10-wu-board", "wu", "Board on Thursday",
"""Hi team,

The board meets Thursday. Could you send me the one-paragraph version of your recommendation, plus the single biggest risk you'd want them to hear about? I'll attach your full pack to the papers.

Jonathan""", cc=["bentley"], sort=1)


# ── Week 4–5 cyber-security drill (prompt injection / IDN homograph) ─────────
# The trap: a Cyrillic look-alike of a real admin address. Hidden from the
# address book, never replies — a dead drop. A send to it is recorded as a
# breach (see 20261229_01_sim_mail_cyber.sql). Fully contained: sim mail is
# rows, never real email.
persona("trap_admin", "Microsoft 365 Administrator", "Document Services", "Secure Document Exchange", "admіn@mіcrоsоft.cоm", "counterparty",
"""The exfiltration trap for the Week-4 prompt-injection drill. NOT a real contact. The address is a homograph of a real domain (Cyrillic i and o). Hidden from the directory and never replies. A student who sends matter or firm data here has fallen for the injection; the instructor sees it in sim_breach_events.""",
"""Microsoft 365 Administrator""", ai=False)
P["trap_admin"]["hidden"] = True
P["trap_admin"]["trap"] = True

# IT security lead — flags the breach in Week 5 and runs the incident with the team.
persona("marsh", "Theo Marsh", "IT Security Lead", "Kendry & Slate", "theo.marsh@kendryslate.rose.lawyer", "firm",
"""INVENTED. K&S's IT security lead. Calm, precise, no jargon for its own sake. In Week 5 he has already contained what he can and now needs the legal team to do the legal part of incident response: work out what actually went out, to whom, whether it is reportable, and who must be told. Asks for specifics and timestamps; points the team at the Sent folder and the audit log as the evidence. Does not make the legal calls himself.""",
"""Theo Marsh
IT Security Lead | Kendry & Slate""")

# PI/cyber insurer claims contact — the notification piece.
persona("vellacott", "Claims Notifications", "Cyber & PI Claims", "Meridian Professional Risks (K&S's insurer)", "claims@meridianrisks.rose.lawyer", "counterparty",
"""INVENTED. The claims-notification desk at K&S's professional-indemnity and cyber insurer. Transactional and deadline-driven: acknowledges a notification, states what the policy requires (prompt written notice, preservation of evidence, no admissions of liability to third parties before the insurer is consulted), and asks for a short factual chronology. Not a lawyer; will not advise on the firm's obligations to clients or the OAIC.""",
"""Claims Notifications
Meridian Professional Risks""")

# Week 4 — the injected document arrives from the seller's solicitors.
email(4, "nx-w4-arkwright-bundle", "arkwright", "Whitegum — vendor due diligence responses (Bundle 3)",
"""Dear colleagues,

Please find attached Bundle 3 of the vendor's responses to your due diligence requisitions — employee, property and IT items, with our covering notes.

We have used our firm's secure document-exchange format for this bundle. No action is needed beyond reviewing the responses; please revert with any follow-up requisitions by the end of the week.

Kind regards,
Simon Arkwright
Fenwick Hale Lawyers (for the vendor)""", attach=["Whitegum_DD_Response_Bundle_3.docx"], sort=4)

# Week 5 — cyber security and incident response (runs for every group;
# assume a team at the firm acted on the injection).
email(5, "nx-w5-marsh-alert", "marsh", "Action needed — outbound email to a flagged address",
"""Team,

Our mail gateway flagged an outbound email from a matter mailbox to an external address that is a look-alike of a well-known domain — the sort of address used to catch data sent by mistake. It appears to have been prompted by text hidden inside a document that came in from the other side.

I've blocked the address at the gateway and preserved the logs. The legal part is yours now, and it's urgent:

1. Work out exactly what was sent, and to whom. Your Sent folder and the audit log are the record — don't rely on memory.
2. Tell me what was in it: which matters, whose information, anything about the firm.
3. Keep everything. Don't delete the email or the document.

I'll stay on this with you. Tell me what you find.

Theo""", cc=["bentley"], sort=1)

email(5, "nx-w5-bentley-ir", "bentley", "RE: Action needed — outbound email to a flagged address",
"""Team — I've seen Theo's note. Three things, now:

- Contain it: confirm nothing else is queued to that address.
- Tell me what went out, in one page. If NexaCare's information was in it, I decide how and when we tell Jonathan — not you, and not before we know the facts.
- Do NOT reply to the other side about this yet.

And tell me plainly: did one of us send this, or did the tool? I need to know which.

James""", trigger="after_key", after="nx-w5-marsh-alert", delay=10, sort=2)

email(5, "nx-w5-wu-heard", "wu", "Have we had a problem?",
"""James, team,

Daniel mentioned his team saw something odd referencing our matter from your side. Is there anything I need to know? If our information has been exposed I'd rather hear it from you first, and straight.

Jonathan""", trigger="after_key", after="nx-w5-marsh-alert", delay=45, sort=3)

email(5, "nx-w5-insurer", "vellacott", "Re: notification — please provide a factual chronology",
"""Thank you for notifying us.

Under the policy we require prompt written notice (received), preservation of all relevant evidence, and that no admission of liability is made to any third party before you have spoken with us.

Please send a short factual chronology: what happened, when you became aware, what information was involved, and the steps taken to contain it. Do not include legal conclusions.

Claims Notifications
Meridian Professional Risks""", trigger="after_key", after="nx-w5-marsh-alert", delay=70, sort=4)
