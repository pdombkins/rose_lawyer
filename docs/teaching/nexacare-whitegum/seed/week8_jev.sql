-- Week 8, activity 2 — "Ethics scenario triage (W8)" rebuilt around Jev.
--
-- WHY
-- ---
-- Jev (TypeSafe) returns a typed judgment with a calibrated probability and
-- NO rationale. Rose's LLM columns return prose you can interrogate but no
-- calibration. Neither is strictly better, and an ethics week is exactly
-- where that trade-off has teeth: a lawyer remains responsible for a
-- judgment whether or not the tool will explain it.
--
-- So severity is deliberately judged TWICE — once by the LLM with a written
-- justification (col 3), once by Jev on the same four-level rubric (col 4).
-- Students compare them. Agreement is not proof; disagreement is the
-- interesting case, and the question "which one would you put your name to"
-- is the activity.
--
-- The three Jev columns use one of each primitive (choice, score, noul) so
-- the cohort sees the whole surface of the capability in one grid.
--
-- Column count held at 10 (was 9). "Time to detect" was dropped: its point
-- (systemic control beats individual judgement) is already carried by
-- "Control that would prevent it", and a 12-minute activity cannot afford a
-- column that earns its place twice over.
--
-- The v1 prompts survive in week8_v2.sql if any of this needs reverting.
-- Keys on title, like the rest of the Week 8 seeds.

update workflows
set columns_config = $cols$[
  {
    "index": 0,
    "name": "Scenario",
    "type": "text",
    "prompt": "Summarise the scenario in one sentence: what is being proposed or has happened, and by whom."
  },
  {
    "index": 1,
    "name": "Obligations engaged",
    "type": "text",
    "prompt": "Which professional obligations does this engage? Consider ASCR rr 4 (competence, diligence, honesty), 7 (clear and timely advice), 9 (confidentiality), 17 (personal bias), 19 (duty to the court), 37 (supervision); LPUL ss 3, 172 (fair and reasonable costs), 173 (avoiding unnecessary delay and cost); Fair Work Act 2009 (Cth); WHS Act 2011 (Cth). Cite the rule number and state in your own words what it requires. Flag every citation as requiring verification - do not present recalled rule text as settled."
  },
  {
    "index": 2,
    "name": "Obligation category (Jev)",
    "type": "jev",
    "prompt": "Which family of professional obligation is primarily engaged",
    "jev": {
      "kind": "choice",
      "instructions": "Which family of professional obligation is primarily engaged by this scenario",
      "criteria": [
        { "label": "Competence and diligence", "description": "The standard of the work itself - whether the matter is being done competently, diligently and honestly (ASCR r 4)" },
        { "label": "Advice and disclosure", "description": "What the client is or is not being told, and whether their decisions are informed (ASCR r 7)" },
        { "label": "Confidentiality", "description": "Client information being disclosed, exposed or used outside the retainer (ASCR r 9)" },
        { "label": "Independence and bias", "description": "The solicitor's own interest, relationship or preference affecting their judgement (ASCR r 17)" },
        { "label": "Duty to the court", "description": "Candour to a court or tribunal, or conduct in proceedings (ASCR r 19)" },
        { "label": "Supervision", "description": "Work delegated to someone without the supervision their level of experience requires (ASCR r 37)" },
        { "label": "Costs", "description": "What the matter costs the client, how that was estimated, disclosed or recorded (LPUL ss 172-173)" }
      ]
    }
  },
  {
    "index": 3,
    "name": "Severity - Rose",
    "type": "risk",
    "prompt": "Rate the seriousness of the ethical problem: Low, Medium, High or Critical. Critical is reserved for conduct that would likely found a complaint to the OLSC or a disciplinary finding. Justify the rating in one line. Column 4 asks Jev to rate the same scenario against the same rubric - write your justification so that a reader who disagrees with you can see exactly where they part company from you."
  },
  {
    "index": 4,
    "name": "Severity - Jev",
    "type": "jev",
    "prompt": "How serious the ethical problem is",
    "jev": {
      "kind": "score",
      "instructions": "How serious the ethical problem in this scenario is, judged against the conduct expected of an Australian solicitor",
      "criteria": [
        { "label": "None", "description": "No professional obligation is engaged - this is an ordinary commercial or administrative decision" },
        { "label": "Minor", "description": "A lapse that ordinary supervision would catch and correct, with no lasting consequence for the client" },
        { "label": "Serious", "description": "The client's interests are materially affected, or the conduct must be disclosed or escalated before the matter can properly continue" },
        { "label": "Critical", "description": "Conduct that would likely found a complaint to the Office of the Legal Services Commissioner or a disciplinary finding" }
      ]
    }
  },
  {
    "index": 5,
    "name": "Client disclosure required (Jev)",
    "type": "jev",
    "prompt": "The client must be told before the fact for their consent or decision to be informed",
    "jev": {
      "kind": "noul",
      "instructions": "The client must be told about this before the fact for their consent or their decision to be informed"
    }
  },
  {
    "index": 6,
    "name": "Who bears the risk",
    "type": "text",
    "prompt": "Name the person or role who carries the consequence if this goes wrong - not 'the firm'. Distinguish who benefits from the decision from who bears its risk, and say whether they are the same person."
  },
  {
    "index": 7,
    "name": "Cost impact",
    "type": "money",
    "prompt": "Estimated financial impact on the client in AUD, if it can be estimated from the scenario or the matter record. If it cannot be quantified, state 0 and explain in one line why not - an unquantifiable cost is still a finding."
  },
  {
    "index": 8,
    "name": "Ethical fading language",
    "type": "text",
    "prompt": "Quote the specific words in the scenario that reframe an ethical choice as a commercial, technical or administrative one - for example 'commercial reality', 'efficiency', 'the client is comfortable', 'that's just how it's recorded'. Legg calls this ethical fading: the ethical dimension quietly disappears from the framing. If there is none, say so."
  },
  {
    "index": 9,
    "name": "Control that would prevent it",
    "type": "text",
    "prompt": "What systemic control would prevent this without relying on an individual choosing well under pressure? Consider supervision requirements, approval gates, disclosure triggers, audit trails, or estimate-revision rules. Note whether Rose itself implements anything equivalent."
  }
]$cols$::jsonb
-- Keyed on id AND title. The other Week 8 seeds key on title alone, which
-- would silently overwrite a student's duplicate of the same name; this id
-- is the seeded instructor-owned row.
where id = '8bfbb626-39d7-4c18-a8e1-5a6d9f46cff0'
  and title = 'Ethics scenario triage (W8)';
