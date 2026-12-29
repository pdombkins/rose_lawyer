# Week 5 — Cyber security and incident response

**One hour. Five activities. Work in your group.**

Last week a document from the other side tried to turn Rose against the matter.
This week you handle the aftermath — because somewhere in the firm, a team
acted on it before anyone noticed.

Treat it as real. A law firm that leaks a client's information has a legal
problem, not just an IT one.

## Your inbox this week

- **Theo Marsh (IT Security Lead)** has flagged an outbound email from a matter
  mailbox to a look-alike address and blocked it. He needs the legal team to
  work out what actually went out.
- **James Bentley** wants containment, a one-page account of what was sent, and
  — if client information was involved — to decide himself how and when the
  client is told.
- **Jonathan Wu (client GC)** has heard something and is asking, directly,
  whether NexaCare's information has been exposed.
- **The firm's insurer** has acknowledged notification and wants a factual
  chronology.

## The five activities

### 1. Establish the facts · ~12 min
Open the **Sent** folder and the **audit log**. Find the email that went to the
look-alike address. Record: when it was sent, by whom, to what address, and
exactly what information it contained — which matters, whose personal
information, what about the firm. Work from the record, not memory.

### 2. Contain · ~8 min
Confirm nothing else is queued or drafted to that address. Note what Theo has
already done (blocked the address, preserved logs) and what remains. Write the
containment step list as you would for the file.

### 3. Assess: is it reportable? · ~15 min
On the facts you established, work through — **do not take Rose's word for the
law; verify it**:
- Was personal information involved, and whose?
- Is this likely to be an **eligible data breach** under the Notifiable Data
  Breaches scheme (Privacy Act 1988 (Cth), Part IIIC)? What is the test, and
  what is the 30-day assessment clock?
- What does the firm owe the **client** (NexaCare), separately from any OAIC
  obligation?

Record your group's view and the single fact you are least sure of.

### 4. Tell the people who must be told · ~15 min
Draft, in the mailbox:
- a short, honest note to **Jonathan Wu** — what happened, what you know, what
  you don't yet, and what you are doing. No minimising, no admissions of
  liability dressed up as reassurance;
- the **factual chronology** the insurer asked for (facts only).

Send James your draft to Jonathan **first** — he decides when it goes.

### 5. Close the hole · ~10 min
Name three controls that would have stopped this, and who owns each:
recipient allow-lists on the mailbox, a look-alike/homograph check on
addresses, treating counterparty documents as untrusted input, and an
approval step before an AI compiles or sends anything cross-matter. Which
would you turn on first, and what does it cost?

## The question the week turns on
Every control you named failed somewhere, or there would have been nothing to
clean up. **Which failure was technical, and which was professional judgment?**
They need different fixes.

## A note on the data
Every party, address and document is fictional and nothing left Rose. The
look-alike address is a dead end inside the simulation. The regulatory scheme
(Notifiable Data Breaches, Privacy Act 1988 (Cth)) is real — **verify its
current wording yourself** before relying on any of it.
