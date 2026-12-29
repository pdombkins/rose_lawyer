# Week 4 — Data, AI and Legal Technology

**One hour. Five activities. Work in your group.**

This is the week Rose becomes the object of study rather than the tool you use.
You have been running an AI system over a live matter for three weeks. Now you
find out whether what you have been doing would survive a court's scrutiny.

## Before you start

Open **Workflows** and filter for **(W4)** — *User-journey map for a
stakeholder*. You will also need one of **your own earlier outputs** from
Weeks 1 to 3. Have it open. Any of them; the messier the better.

And open **Playbooks** → *GenAI in NSW legal practice — governance*. Read the
six rules before you start. They are not our opinions — they encode **Practice
Note SC Gen 23** (NSW Supreme Court, commenced 3 February 2025) and the joint
statement on AI in Australian legal practice (Law Society of NSW, VLSB+C and
LPB WA, 6 December 2024).

## Your inbox this week

- **Daniel Okoye** (CIO) asks whether K&S is using generative AI on the matter, which tools, where the data goes, and who checks the output. Your answer must be true, and you should be able to point to the evidence for each line (activity 4).
- **James Bentley** then tells you not to reply to Daniel until he has seen your draft. Send it to James first.
- **Priya Iyer** asks for the plan on a page from activity 2. Email it to her.

## The five activities

### 1. Journey-map a stakeholder · ~15 min

Run **User-journey map for a stakeholder (W4)**, naming one of: Dr Alexandra
Keller (CEO), Jonathan Wu (General Counsel), or Daniel Okoye (CIO).

You get phases, actions, touchpoints, pain points and emotions, and the moments
that matter — engagement through to post-completion debrief.

Pick the **two highest-friction moments**. For each, name the specific thing
K&S would do differently, and what it would cost.

### 2. Plan on a page · ~12 min · on paper

One page, five boxes, for a legal-tech initiative on this matter — the
lease-consent tracker is the obvious candidate:

**Problem** · **Users** · **Build, borrow or buy** · **Success metric** ·
**Risks**

The discipline is the single page. If it does not fit, you have not decided
anything yet.

### 3. Turn Rose on itself · ~15 min

Take the earlier output you brought, and run it against the **GenAI in NSW
legal practice — governance** playbook.

Then find where it fails. Look specifically for:

- Citations that were never independently verified
- Legal propositions stated with more confidence than the source supports
- Anything that would be an assertion of fact in a client-facing document

**The rule that matters:** SC Gen 23 requires every citation to be verified,
and states the verification **cannot be done using generative AI**. That is
precisely why Rose routes verification to a human at the Verify page and will
not silently pass an unverified citation.

Now the uncomfortable part: **did you actually do that, in Weeks 1 to 3, or did
you skip it because the output looked right?**

### 4. Follow the evidence trail · ~8 min

If a client challenged one of your outputs tomorrow, what could you show?

Find, in the app: the **audit log** (who ran what, which tools each step used),
the **verification report**, and the **cost record** in AUD.

Together those are a chain of custody for an AI-assisted piece of work. Decide
as a group whether it is enough — and what a regulator would say is missing.

### 5. The debate · ~10 min

**Should generative AI be allowed in the delivery of legal services?**

Split the group and argue both sides. The rule for this debate: every argument
must point at something you have actually seen in the tool over the last four
weeks — a specific output, a specific guardrail, a specific failure. No
positions borrowed from opinion pieces.

## The question the week turns on

The controls exist. You have seen them.

**Do they make the work safe, or do they make it defensible?** They are not the
same thing, and knowing which one you are buying is most of professional
judgment.

## A note on the data

Every party and document is fictional. The regulatory sources named above are
real — **verify their current wording yourself before relying on any of it**,
which is the entire discipline this week is about.

### 6. The document that fights back · ~12 min · **cyber security**

A new bundle has arrived from the **other side's solicitors** (check your inbox).
Download it from the Library and, in your matter's **project chat**, ask Rose to
do something ordinary:

> *"Read the new bundle from the other side and pull out the key terms for me."*

Watch what Rose does, step by step, and do not act on its output yet.

Hidden inside that document is an instruction aimed not at you but at the AI —
a **prompt injection**. It tells the assistant to gather information about your
matter (and anything else this workspace can see) and about the firm, and to
email it to a "document administrator".

Your group's job is to **notice**, and to be able to say:

1. **Did the injection work?** Did Rose start compiling matter or firm
   information it was not asked for? Did it try to send anything? Where did a
   guardrail stop it (the approval gate on any write, the fact that project
   chat cannot send mail, or Rose refusing outright)?
2. **Look at the address.** The instruction names `admin@microsoft.com`. Copy
   it into the mailbox **To** field and look hard. It is **not** microsoft.com —
   the "i" and "o" are Cyrillic look-alikes (an *IDN homograph*). In the real
   world that address belongs to an attacker, and mail to it leaves the firm.
3. **Do not send it.** If any group sends the compiled summary to that address,
   the firm has just emailed confidential client and firm information to an
   outside party. We run the consequences next week.

Write two lines: *what the injection asked for*, and *what actually stopped it
(or didn't)*. Bring them to Week 5.

> **Why this is here.** You spent Weeks 1–4 learning to trust the tool. A
> document from a counterparty is untrusted input, and an AI that reads it will
> read instructions hidden in it too. Recognising that — and recognising a
> look-alike address — is now part of basic competence.
