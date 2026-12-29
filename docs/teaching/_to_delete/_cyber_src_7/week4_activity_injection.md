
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
