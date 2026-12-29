# Gamified group scorecard + semester leaderboard (design)

Peter wants, per teaching week, a **scorecard** showing how each group performed
on each rose.lawyer activity — projectable at the end of class — plus an
**end-of-semester leaderboard** of total scores. Applies to both case studies
(NexaCare and Ostrel), both running T1 2027.

## Decisions (confirmed)
- **Tiered points** per activity: `attempt` + `standard` + `bonus`.
- **Auto-detected signals + instructor overrides.** The platform auto-scores the
  in-Rose activities; the instructor can override/add points per group/activity.
- **Evidence upload** for the activities that leave no telemetry:
  - "on paper" activities → group uploads a **photo**.
  - debate / discussion activities → group uploads **audio**, transcribed to text.
- **Free transcription** (not Peter's paid APIs): **in-browser Whisper**
  (transformers.js, `Xenova/whisper-base`, WASM/WebGPU). Audio is transcribed
  client-side on upload; only the transcript text (and the audio in R2) is
  stored. Zero API cost, zero backend compute. Lighter fallback if ever needed:
  the browser Web Speech API (live capture, Chrome-only).
- **Full build**: scoring config + Admin→Scorecard (per week, projectable) +
  Admin→Leaderboard (semester).

## What is / isn't auto-detectable
Auto (per group, joined via `ks.matter_projects.group_id` → project → case):
- **Workflow run** (`agent_runs`): ran it / finished / passed senior-partner review.
- **Tabular review** (`tabular_reviews`): created / run completed.
- **Verify** (`verification_reports`): citations adjudicated.
- **Sim email** (`sim_messages`, has `week`+`group_id`+`direction`): sent the week's emails.
- **Cyber trap** (`sim_breach_events`): avoided the look-alike address (bonus) vs breached (0).
- **Engagement** (`chat_messages`, `query_costs`): volume/spend as a tie-breaker.
Not auto: on-paper work, debates, and the *correctness* of legal reasoning —
these come from uploaded evidence + the instructor's points.

## Data model (public schema)
- `scorecard_weeks(case_id, week, starts_on, ends_on, label)` — T1 2027 calendar
  (no Week 6; W5 window runs to the end of flex week so late work still counts).
- `scorecard_activities` — the **rubric, as editable data** (so point values are
  tuned in the UI, never in code): `case_id, week, activity_key, label,
  detect_type, detect_ref, points_attempt, points_standard, points_bonus,
  sort, active`. `detect_type` ∈ {workflow, tabular, email, verify,
  trap_avoided, engagement, manual, evidence_photo, evidence_transcript}.
- `scorecard_scores` — one row per group×activity:
  `auto_attempt/standard/bonus (bool)`, `auto_points`, `manual_points` (override
  when set), `final_points` = `coalesce(manual_points, auto_points)` (generated),
  `manual_note`, `updated_by/at`.
- `scorecard_evidence` — uploaded proof: `kind (photo|audio|transcript|text)`,
  `r2_key`, `file_name/mime/bytes`, `transcript_text`, `uploaded_by`.
- View `scorecard_project_case(project_id, group_id, case_id)` — maps each group
  project to its case via `mp.matter_id = any(sim_cases.ks_matter_ids)`.

## Scoring engine (backend, service-role; scope enforced in code)
For each case/week/group/activity in the rubric, compute the three tier flags
from the signal tables bucketed by the week window (email uses `sim_messages.week`
directly), then `auto_points = attempt·pA + standard·pS + bonus·pB`, upsert into
`scorecard_scores`. Runs on demand (instructor opens/refreshes the scorecard) and
can be scheduled. `final_points` prefers the manual override.

## Pages
- **Admin → Scorecard** (per week): groups × activities grid, auto ticks + points,
  evidence thumbnails/links, inline manual point entry, group totals, a **Project**
  (fullscreen) mode for end of class, and a Recompute button.
- **Admin → Leaderboard**: semester totals per group, per-week breakdown, ranking.
- **Group evidence upload**: a "This week" card on the group project — upload a
  photo (paper) or audio (discussion); audio is transcribed in-browser and the
  transcript saved as evidence for the instructor to score.

## Build order
1. Schema + week calendar (this migration).  2. Default rubric generated from the
guides.  3. Backend engine + evidence/transcription + `/scorecard` routes.
4. Frontend pages + in-browser Whisper.

## Refinements (2026-12-30, after review)
- **Ostrel only.** NexaCare rubric rows remain in the DB but are dormant; the
  engine and pages operate on `case_id='ostrel'`. (Delete or re-activate NexaCare later if wanted.)
- **Transcripts, not audio.** `scorecard_evidence.kind` ∈ {photo, transcript, text};
  audio is never stored. In-browser Whisper may still *produce* the transcript
  client-side, but only the text is saved.
- **AI grades the evidence.** For activities whose score comes from uploaded
  evidence (diagrams → vision, transcripts/text → text), an LLM evaluates the
  evidence against the activity's `criteria` and returns a **score + reasoning**,
  stored as `ai_points` / `ai_reasoning` / `ai_model` / `ai_evaluated_at` on
  `scorecard_scores`. Precedence: `final_points = coalesce(manual_points, ai_points, auto_points)`
  — the instructor can always override. AI grading is low-volume (per group ×
  evidence activity × week) so it uses the configured Rose model; spend →
  `query_costs` source `scorecard_ai`. (Transcription stays free/in-browser; only
  grading uses the model.)
- Each Ostrel activity now carries a `criteria` line (what the grader assesses),
  seeded from the week guides.
