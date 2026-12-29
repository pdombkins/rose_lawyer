# Week 4 — Data, AI and Legal Technology

**Ostrel AI · One hour · Five activities · Work in your group**

The financing documents arrived this week, four of them from two US firms, and they are supposed to say the same thing. Investors will vote and get paid according to the numbers in them. This week you use technology to check those numbers, and then check the technology.

---

## Before you start

New folder: **Ostrel — Week 4 — Data, AI & legal technology**:

- **OS_W4_Negotiated_Term_Sheet_Summary** — what the founders and Horizon Peak signed
- **OS_W4_Memorandum_of_Terms_Full** — investor counsel's long form, "saying the same thing"
- **OS_W4_Restated_Charter_Draft** — the Delaware charter, first draft
- **OS_W4_Pro_Forma_Cap_Table** — Vanguard's cap table, which the charter's numbers came from
- **OS_W4_Research_Note_Draft_AI_Assisted** — a junior's AI-assisted note, **not yet reviewed**

K&S does not advise on Delaware law. You are checking whether the documents are **consistent with each other and with what was agreed**, and what they mean for the Australian company. You are not giving a view on whether they are good Delaware drafting.

---

## Your inbox this week

- **Sarah Jenkins** sends the financing drafts and says the charter "tracks the signed term sheet". Reply after activity 1 and activity 3: what you found, and the question you need Vanguard to answer.
- **Aisha Rahman** sends you her AI-assisted research note before it goes to David. Activity 4 is your review. Reply to her with what is wrong and what she should do about it.

---

## The five activities

### 1. Predict, then extract · ~15 min

**On paper first:** for each term below, write down what you expect every document to say, based on the negotiated term sheet:

> liquidation preference · who approves protective-provision matters · drag-along approvals · mandatory conversion trigger · founder acceleration · exclusivity

Now run the tabular workflow **Cross-document consistency review (OS W4)**. Attach the initial term sheet from Week 2 and the four Week 4 financing documents. You get one row per document.

Mark every cell where a document **departs from the signed term sheet**. Which departure would matter most to Elena, and which to Ray Delgado?

### 2. Who holds the vote? · ~10 min

Look at the **protective provisions** column. The negotiated term sheet says *"a majority of the Series A Preferred"*. The charter says *"Requisite Holders"*. Look up how the charter defines it.

On paper, using the cap table: what share of the vote does Horizon Peak have under each version? And Lone Star? Who can block a future financing on their own?

### 3. Is the cap table right? · ~15 min

Run **Cap table reconciliation (OS W4)**. Attach the cap table, both term sheets, the charter and **OS04_Founder_Intake_Notes**.

Read Step 1, the inputs register, first. Which input does **no document state**, so that the cap table simply assumes it?

Then Step 2: does Vanguard's own arithmetic hold? Check one calculation by hand. Then Step 4: if the SAFE number is wrong, how many other documents carry the error?

Finally, read Rose's draft question to Vanguard. Is it a question, or an accusation phrased as one?

### 4. Mark the junior's homework · ~12 min

Open **OS_W4_Research_Note_Draft_AI_Assisted**. It was drafted with an AI assistant and has not been reviewed.

Use Rose's **Verify** page to check every case it cites. Then, as a group, find:

- a case that may not exist;
- a real case whose holding is **overstated**;
- a statement about legal fees in NSW that is wrong;
- a recommendation that comes too late to be useful.

Rose will not pass an unverified citation silently. The note's author did, and sent it to a senior associate.

### 5. What would you automate? · ~8 min

Today you used an extraction table, a calculation workflow and a citation checker. For each one, write one line: **what it saved**, **what it got wrong or could have got wrong**, and **who must still sign off**. Then pick the one check you would make compulsory on every K&S financing matter.

---

## The question the week turns on

Every document this week came from a competent US firm, and every one of them could be wrong. Rose could also be wrong. When the source, the tool and the reviewer can each make mistakes, what does it mean to say the documents have been checked?

---

## A note on the data

The financing documents are reproduced as received, including their errors. The cap-table issue depends on an input that no document states, so state your assumption and show your working. The research note contains **deliberate errors**. Do not reuse any citation from it without verifying it.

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
