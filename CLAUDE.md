# Memory — Rose

## Me
Peter Dombkins, Adjunct Associate Professor in Legal Transformation (UNSW). Building Rose as a **research and educational** project for teaching law students about legal technology — not for commercial use.
Email: pdombkins@gmail.com
GitHub: pdombkins/rose_lawyer

## Project
**Rose** — Australian fork of Mike OSS. AI legal assistant for Australian/NZ law. **For research and educational purposes only** (not commercial; not legal advice).
- Repo: https://github.com/pdombkins/rose_lawyer
- Website: rose.lawyer
- Stack: Next.js 16 (Turbopack) frontend · Express TypeScript backend (`tsx watch`) · Supabase (auth + Postgres) · Cloudflare R2

## Key Architecture
| Layer | Detail |
|-------|--------|
| Frontend port | 3000 |
| Backend port | 3001 |
| DB | Supabase (Postgres + Auth) |
| Storage | Cloudflare R2 |
| LLM providers | Anthropic (Claude), Google (Gemini) |

## Terms & Abbreviations
| Term | Meaning |
|------|---------|
| **Rose** | The platform (Mike OSS, Australian fork) |
| **Jade** | jade.io (BarNet) — primary AU legal source when admin-approved: citation validation + judgment fetch (AI content-check). Requires BarNet's written permission for automated access |
| **AustLII** | Australasian Legal Information Institute — **default fallback, human-validated only**, when Jade access is off or unapproved. Rose never scrapes or fetches AustLII automatically (AUP prohibits automated/AI use) — it only computes an outbound AustLII search link, which the user opens and checks themselves, then records their own verdict |
| **auslaw-mcp** | Third-party MCP wrapper for AustLII — NOT used (would require automated fetch, contrary to AustLII's AUP) |
| **AGLC4** | Australian Guide to Legal Citation, 4th edition — citation format standard |
| **MNC** | Medium Neutral Citation — e.g. [2024] HCA 5 |
| **R2** | Cloudflare R2 — S3-compatible object storage for uploaded documents |
| **SSR** | Server-Side Rendering (Next.js) |
| **RLS** | Row Level Security (Supabase/Postgres) |
| **query_costs** | Supabase table recording token usage and AUD cost of every LLM call |
| **StreamChatResult** | Backend type carrying fullText + inputTokens + outputTokens + model |
| **cost badge** | Small AUD cost label shown under each assistant response |

## Legal Research Architecture (Jade primary, AustLII human-validated fallback)
- **Module**: `backend/src/lib/jade.ts` · tools `backend/src/lib/legalSourcesTools/jadeTools.ts` · route `backend/src/routes/jade.ts` (mounted at `/jade`)
- **Citation validation** (`validateJadeCitation`): HEAD check against `jade.io/mnc/{year}/{court}/{num}`
- **Case / legislation search**: returns a Jade.io search link (no authorised machine-search interface without BarNet permission)
- **Document fetch** (`fetchJadeDocument`): `jade.io/content/ext/mnc/...` (may return SPA shell)
- **Tools**: `jade_search_cases`, `jade_search_legislation`, `jade_validate_citation`, `jade_fetch_document`, `jade_format_citation`
- **⚠️ Permission**: automated Jade.io (AI content-check) access requires BarNet's prior written permission, gated behind an admin toggle (`app_settings` Jade-access-approved flag) — for research/education use only
- **AustLII fallback (default when Jade access is off/unapproved)**: Rose computes an outbound AustLII **search link** only (`austliiSearchUrl()` in `backend/src/lib/verification/assertionCheck.ts`) — it is never fetched or scraped server-side. The human user opens it in their own browser, reviews the result, and records their own verdict via `PATCH /verify/:id/assertions/:assertionId`. This is the C024 Deep-verify human self-validation path; see `/verify` page
- **No auslaw-mcp** (would require automated AustLII fetch, contrary to its AUP)

## Cost Tracking
- Costs stored in `query_costs` Supabase table (run `supabase/migrations/20240705_query_costs.sql`)
- AUD rate fetched daily from open.er-api.com; fallback 1.55
- Model prices in `backend/src/lib/pricing.ts` (retail rates — update for enterprise plans)
- SSE event `{ type: "cost", model, inputTokens, outputTokens, costUsd, costAud }` emitted before `[DONE]`

## Dev Workflow
```bash
npm run dev --prefix backend   # port 3001
npm run dev --prefix frontend  # port 3000
```
- Git lock issue: dev servers hold `.git/index.lock` — run `rm -f .git/HEAD.lock .git/index.lock` from a free Terminal tab before committing
- SQL migrations: run manually in Supabase SQL Editor (sandbox has no internet)

## Fork Scan (feature discovery)
- Upstream: `willchen96/mike` (Mike OSS). Scanner: `scripts/fork-scan/scan.mjs` — runs in background on every launch via `Start Rose.command`; report auto-opens only when new items found
- Register: `scripts/fork-scan/register.json` (seen forks/commits, feature IDs F001…). Reports: `scripts/fork-scan/reports/latest.html` + `latest.md`. Log: `last-scan.log`
- First run = full baseline; later runs incremental (skips forks whose `pushed_at` is unchanged)
- No GitHub token by default (60 req/hr); optional token via `GITHUB_TOKEN` or `scripts/fork-scan/.token` (gitignored)
- **Adoption workflow**: when Peter says "Adopt F003…" → look up ID in `register.json` → fetch `https://github.com/{repo}/commit/{sha}.patch` → adapt into Rose (respect Jade-only rules, AGPL-3.0) → set that feature's `status` to `"adopted"` in register
- Force full rescan: `node scripts/fork-scan/scan.mjs --reset`

## Adopted Fork Features (2026-07-19, branch `adopt-fork-features`)
- **F005/F004/F003/F002** (upstream catch-up): new `backend/src/lib/chat/` engine (streaming, prompts, toolDispatcher), Excel/PPT support, citation-quotes UI (document citations only), DocPanel, Library (`library_kind` on `documents`, `/library` route), review-panel polish
- **F211** (jmclark-lab): RAG knowledge base + playbooks. Embeddings = Gemini `gemini-embedding-001` @1536 dims (`backend/src/lib/llm/embeddings.ts`, GEMINI_API_KEY). KB ingests from Library: `POST /library/:documentId/index` (source='library'). Tools: `search_knowledge`, `list_playbooks`, `review_against_playbook` in `chat/tools/kbTools.ts`. Embedding spend → `query_costs` (source `kb_embedding`, estimated tokens)
- **CourtListener fully excluded** (was inherited from fork point; not exposed as tools or prompt). Jade/AustLII verification chain + admin toggle untouched
- **Excluded**: `user_profile_email` migration (schema.sql already has the column); CourtListener tools; case-citation (cluster_id) pipeline branch
- **Migrations to run** (Supabase SQL editor, in order): `20260625_01_workflow_metadata.sql`, `20260629_01_workflow_open_source_submissions.sql`, `20260703_02_project_practice.sql`, `20260704_01_chat_message_citations.sql`, `20260710_01_library_documents.sql`, `20260710_knowledge_base_and_playbooks.sql` (all in `backend/migrations/`)
- Old `chatTools.ts` / `legalSourcesTools/` removed — jade/verification tools now live in `backend/src/lib/chat/tools/`

## Competitor Scan (feature discovery)
- Tracks feature announcements from **Harvey** (harvey.ai), **Legora** (legora.com), **CoCounsel** (Thomson Reuters). Runs in parallel with the fork scan on launch via `Start Rose.command`
- Scanner: `scripts/competitor-scan/scan.mjs`. Register: `scripts/competitor-scan/register.json` (features `C001…`, grouped by capability, vendor tag). Reports: `scripts/competitor-scan/reports/latest.html` + `latest.md`. Log: `last-scan.log`
- **Two-tier**: (1) node script on every launch fetches vendor blog/release-note index pages, primes a silent baseline on first successful fetch, then flags net-new posts as `status:"new"` ("Needs triage"); (2) weekly Claude scheduled task `competitor-feature-refresh` (Mon 08:00) re-researches with web search, turns raw posts into grouped/summarised feature entries, ages old `new` flags to `seen`
- First run seeds ~29 curated baseline features (to-date). Report groups by capability (Agents & workflows, Drafting, Research & citations, Document review, Knowledge & playbooks, Voice/multimodal, Mobile/integrations, Analytics/admin, Platform/models); filter by New-only or vendor
- **Build workflow**: when Peter says "Design and build C005…" → look up the `C0xx` id in `register.json` → design + implement into Rose respecting Jade-only/AGPL/AU rules → set that feature's `status` to `"built"` in register
- Force fresh baseline: overwrite register.json with an empty shell (scanCount 0) and re-run

## Preferences
- Concise and direct responses
- No unnecessary explanation or verbosity
- Australian law context throughout

## 2026-07-20 Build — 19 competitor features + Kimi K3 (design: docs/design/2026-07-20_c-features_kimi3_design.md)
**Built** C002 C004 C007 C011 C013 C014 C015 C018 C019 C022 C024 C025 C026 C030 C031 C032 C033 C036 C040 (register statuses set to `built`) + Moonshot/Kimi K3 provider.

### Platform primitives
- **Agent runtime (P1)** `backend/src/lib/agents/` (types/planner/rolePrompts/executor/events) + `routes/agents.ts` + `/agents` page. Plan → approval gate (C030) → DAG executor (≤3 parallel steps), each step = `runLLMStream` with role-scoped `toolAllowlist`. Run kinds: assistant, workflow, draft_from_precedent (fixed 3-step plan). Costs → `query_costs` source `agent_step`.
- **Notifications (P2)** `lib/notifications.ts` + `routes/notifications.ts` + `/notifications` page + sidebar badge. Email via `RESEND_API_KEY` (env-gated) + per-user opt-in (`user_profiles.email_notifications`, Account → Features).
- **Audit + RBAC (P3)** `lib/audit.ts` (`recordAudit` in toolDispatcher/routes), `lib/rbac.ts` (org roles admin/supervisor/member; project roles owner/editor/reviewer/viewer, deny-by-default = ethical wall). `project_members` (backfilled from `shared_with`; legacy fallback still honoured in `access.ts`). Members API: GET/PUT/DELETE `/projects/:id/members`. Admin → Audit page + CSV.
- **Model registry (P4)** `lib/llm/models.ts` now data-driven (`MODEL_REGISTRY`); `pricing.ts` reads it. **Kimi K3**: provider `moonshot` via `lib/llm/openaiCompat.ts` (chat-completions). Self-host preferred: `KIMI_BASE_URL` (vLLM/SGLang; $0 recorded; `KIMI_MODEL`/`KIMI_INPUT_PRICE`/`KIMI_OUTPUT_PRICE` overrides) → fallback hosted `api.moonshot.ai/v1` (`MOONSHOT_API_KEY` env or user key).

### Features
- **Verify (C024)** `lib/verification/assertionCheck.ts` + tool `verify_assertions` + `routes/verify.ts` + `/verify` page. Jade toggle ON → AI content-check; OFF → human self-validation with outbound Jade/AustLII **search links only** (Rose never fetches AustLII); report complete only when all assertions adjudicated.
- **Regwatch (C018)** `lib/regwatch/` (curated official RSS only: FRL, ASIC, ACCC, OAIC, APRA, FWO, NZ legislation) + `routes/regwatch.ts` + `/regwatch` page; 6-hourly timer in index.ts (`REGWATCH_DISABLED=1` to disable).
- **Tabular v2** typed columns (`type`: date/money/duration/boolean/risk) + per-column `reference_document_id` (C031) in generate pipeline; `PATCH /tabular-review/:id/cells/:doc/:col` manual edit w/ AI-value provenance + edit UI in TRSidePanel (C032); completion notifications; `POST /tabular-review/ask` + TabularAskModal + agent tool `tabular_ask` (C025, `lib/tabularAsk.ts`; doc→text via `lib/extractText.ts`).
- **Knowledge** `clauses` table + `lib/clauses.ts` + `/clauses` page + tools `save_clause`/`search_clauses` (C026); playbook-builder tools `create_playbook`/`upsert_playbook_rule`/`delete_playbook_rule` + Playbooks "Build with AI" → seeded agent run (C002); org context `app_settings.org_context` (admin UI) + `user_profiles.personal_context` (Account → Features), injected in `runLLMStream` (C033); Admin → Workspace knowledge (C036).
- **Admin analytics (C004)** `GET /admin/analytics` + `/admin/analytics` page (KPIs, cost by model/feature, tool usage, **cohort comparison** via `user_profiles.cohort`, `PATCH /admin/users/:id/cohort`).
- **Exports (C040)** `lib/exports.ts` + `POST /download/export` (DOCX/PDF/MD, optional AGLC4 LLM restyle) + Export UI on agent runs.
- **MCP server (C007)** `routes/mcpServer.ts` at `/mcp-server` (Streamable-HTTP JSON-RPC; tools: search_knowledge, list_playbooks, review_against_playbook, search_clauses, jade_validate_citation, jade_format_citation, verify_assertions). PATs: `routes/pats.ts` (`/pats`, sha256-hashed, shown once).
- **C014** `POST /workflows/:id/compile` (NL → plan_template) + `POST /workflows/:id/run` (→ agent run, approval-gated). **C011/Kimi** in ModelToggle/settings.

### Migrations to run (Supabase SQL editor, in order)
`20260721_01_agent_runtime.sql` · `20260721_02_notifications.sql` · `20260721_03_audit_rbac.sql` · `20260721_04_moonshot_api_key_provider.sql` · `20260721_05_clauses.sql` · `20260721_06_workflow_plan_template.sql` · `20260721_07_regwatch.sql` · `20260721_08_org_context_pats.sql` · `20260721_09_verification_reports.sql` (all in `backend/migrations/`)

### New env vars (all optional)
`KIMI_BASE_URL` `KIMI_MODEL` `KIMI_INPUT_PRICE` `KIMI_OUTPUT_PRICE` `MOONSHOT_API_KEY` · `RESEND_API_KEY` `NOTIFICATIONS_FROM_EMAIL` · `REGWATCH_DISABLED`

## 2026-07-21 Build — C076 C077 C078 C079 + scan --no-fetch (design: docs/design/2026-07-21_c076-c079_design.md)
- **C078 cell refresh**: `regenerate-cell` now has v2 parity (C015 type hints, C031 reference doc, provenance in content JSON: `regenerated_by/at`, `superseded_manual_summary`), audit-logged, UI confirm before overwriting manual edits. Tabular pipeline now records **estimated** spend (chars/4) → `query_costs` sources `tabular` / `tabular_ask` (was previously unrecorded).
- **C079 bulk import**: `POST /clauses/import` (≤500 rows; batch embeddings; dupe-skip) + `POST /playbooks/:id/rules/import` (append). `lib/csv.ts` both ends. UI: Import CSV on /clauses (`CsvImportButton`) + playbook editor (client-side parse into draft, Save persists).
- **C077 consumption**: `query_costs.project_id` (populated by runLLMStream + tabular paths), `GET /user/usage`, `PATCH /user/budget`, `GET /projects/:id/usage`, Account → Usage page, AI-spend in ProjectDetailsModal, `costByProject` in admin analytics, soft budgets (`user_profiles.monthly_budget_aud`; daily sweep notifies at 80%+, `BudgetBanner` on assistant at 100%; NEVER blocks).
- **C076 Lists**: `list_items` table (task/fact/deadline; RBAC via project_members), `routes/lists.ts` at `/projects/:id/list`, tools `list_list_items`/`add_list_item`/`update_list_item_status` (project chats + agents; write tools = intake/drafting only, added to WRITE_TOOLS → approval gate), daily deadline sweep (72h, NotificationKind `deadline`), Lists tab on project page with Run-with-agent (links `agent_run_id`; human confirms completion).
- **scan.mjs `--no-fetch`**: report-only rebuild — no network, no scanCount bump, no new→seen aging. Use for sandbox-driven refreshes.
- **Migrations** (in order): `20260722_01_query_costs_project_budgets.sql` · `20260722_02_list_items.sql`. **New env (optional)**: `BUDGET_ALERTS_DISABLED`, `LISTS_REMINDERS_DISABLED`.

### Deferrals — all completed 2026-07-20
- ✅ AddColumnModal: "Value type" (C015) + "Reference document" (C031) selectors; saved on column config.
- ✅ "Verify citations" (ShieldCheck) button on assistant messages → creates a Deep-verify report and opens `/verify?report=…`.
- ✅ `ProjectMembersModal` (roles editor/reviewer/viewer, owner-managed, replaces PeopleModal for projects); PAT management section on Account → API Keys ("MCP access tokens", shown once, copy + revoke).
- ✅ Boot recovery: `recoverOrphanedRuns()` in executor, called 10s after startup — `running` runs resume (completed steps preserved, in-flight steps reset to pending).

## 2026-07-26 Build — Workflow transparency (design: docs/design/2026-07-26_workflow-transparency_design.md)
Workflows are now a **declared, inspectable process** rather than an opaque prompt.
- **Workflow blueprint** `backend/src/lib/workflows/blueprint.ts` — one LLM call derives a typed spec from `prompt_md`/columns: per step `name`/`objective`/`role`/`depends_on`/`inputs`/`outputs`/`quality_criteria` (id'd `S2-Q1`)/`silent_failure {risk, modes, mitigation}`/`max_rework`, plus a workflow-wide silent-failure overview. Cached in `workflow_blueprints` keyed by sha256 of the source (auto-invalidates on edit); works for builtin string ids and user uuids alike. `blueprintToPlan()` → `AgentPlan`; `stepInstruction()` inlines objective + criteria + known failure modes so the agent knows the rubric it'll be graded on. **Tool allowlists are still derived server-side from role — the blueprint never widens access.**
- **Overview page** `WorkflowProcessMap.tsx` (shared, DAG laid out by longest-path depth + measured SVG connectors) + `WorkflowBlueprintPanel.tsx`. `WorkflowDetailPage` is tabbed: Overview (default) / Instructions|Columns.
- **Duplicate & edit with AI** `POST /workflows/:id/duplicate` (works on read-only builtins; copies the blueprint across) + `POST /workflows/:id/edit-chat` (`lib/workflows/editChat.ts`) + `WorkflowEditChatModal`. Returns a complete revised `skill_md` + change list; nothing saved until Apply.
- **Pre-flight gate (C-style, before any execution)** `lib/workflows/preflight.ts` + `PreflightGate.tsx`. Samples the actual attached documents and re-scores each step. Structural checks (unreadable/scanned PDFs, no docs, >400k chars, blueprint's own high-risk steps) are deterministic; the model layer catches input/step mismatch, summarisation-of-dense-drafting, jurisdiction, "not found"→"not applicable". High risk ⇒ run created with status **`paused`** (nothing executed) and the user gets exactly two options: Continue anyway, or Stop & edit the workflow → `POST /agents/:id/preflight-decision`. Fails **open but loud** if the check itself errors.
- **Senior-partner review + rework loop** `lib/agents/partnerReview.ts`, wired into `executor.ts` `runStep()`. Per-criterion verdict + reasons + inference level (verbatim/low/moderate/high) with the inferential statements named. `rework` → `reworkPreamble()` appended, step re-runs up to `max_rework`. Reviewer never rewrites the work; `cannot_assess` is a defect not a pass; an `accept` alongside any `not_met` is coerced to `rework`; a failed reviewer marks the step `degraded` and the UI says it was NOT reviewed. Never-accepted steps hand downstream a flagged, provisional output. Ad-hoc runs get `implicitBlueprintStep()` so the gate applies there too.
- **Live run view** `(pages)/agents/page.tsx`: steps **expanded by default** (state tracks what's been *collapsed*), thinking trace shown inline (new `agent_step_reasoning` SSE event), process map above with current step + `Now on step N` chip + distinct `reworking` state.
- **Completion report** `lib/agents/report.ts` + `GET /agents/:id/report` — assembled from persisted data only (no LLM, so it can't hallucinate): per step objective/attempts/reasoning/sources actually touched/every review/inference level; run-level overall inference, `reworked_positions`, `unreviewed_positions`. Export selector: Output vs Process report (DOCX/PDF/MD).
- **Assistant workflow run mode**: Use modal offers Guided workflow (default — agent runtime, map, review, report) or Assistant chat (previous skill-in-chat behaviour). Tabular still creates a Tabular Review, but passes the gate first.
- **Fixed**: `POST /workflows/:id/compile` selected a non-existent `skill_md` column (it's `prompt_md`; `skill_md` is only the API alias), so plan templates compiled from an empty instruction.
- **Migration**: `20260726_01_workflow_blueprints.sql` (`workflow_blueprints`; `agent_runs.blueprint`/`preflight`; `agent_steps.review`/`attempt`). **New `query_costs` sources**: `workflow_blueprint`, `workflow_preflight`, `workflow_edit`, `partner_review`.

## 2026-07-24 — Legal resources tab + Jade-gating fix
- **Library → Legal resources** (new tab, `/library/resources`): combines the two former root-level design docs (`australian-legal-sources-map.md`, `citation-verification-gate.md`) plus Regwatch feeds into one list — jurisdiction, title, hyperlink, and a live AI-accessible vs user-only badge. Data: `backend/src/lib/legalResources.ts`. API: `GET /library/legal-resources` (resolves against the live `jade_access_approved` setting), `GET /jade/access-status` (lightweight non-admin boolean, used by the Agents page too). The two root markdown docs are left in place as detailed rationale; the Library tab is now the single combined reference.
- **Jade-gating fix (real gap, not just labels):** `jade_search_cases`/`jade_search_legislation`/`jade_fetch_document` in `toolDispatcher.ts`, and `jade_validate_citation` in the MCP server (`routes/mcpServer.ts`), were calling Jade.io directly with **no check** of the `jade_access_approved` admin toggle — only the dedicated `verify_citation`/`verify_assertions` tools were gated. All four now check `getJadeAccessApproved()` first and return an AustLII-search-link fallback when Jade access isn't approved.
- **Agent runtime now Jade-aware end to end:** `agents/types.ts` `ROLE_TOOLSETS` → `roleToolset()`/`roleToolsets(jadeApproved)` (also fixes a dead `jade_validate_citation` reference that had no matching tool schema — replaced with the real gated `verify_citation`). `planner.ts` (`planRun`/`sanitizePlan`) and `rolePrompts.ts` (`buildRolePrompt`) now take/compute `jadeApproved` and change both the tool allowlist and the prompt wording accordingly (Jade.io vs "AustLII manual verification only"). Call sites updated: `routes/agents.ts`, `routes/workflows.ts`, `agents/executor.ts`.
- **Agents page** (`/agents`): role-reference panel ("What each agent role uses") now fetches live Jade-access status and swaps "Jade.io — …" source chips for "AustLII — manual search link" when access isn't approved, plus a status banner at the top of the panel.
- **Group member invite/registration status** (Admin → Student groups): `GET /groups/:id` now joins the `invitations` table by email → per-member `invited` + `invited_at` (latest send). Member list shows Registered vs Not-registered, and for unregistered members whether an email invite was sent + date (hidden once registered).
- **⚠️ Superseded 2026-07-28 (see below):** the action-link approach described in the next bullet was replaced — mail scanners were redeeming the links. Keep the Resend transport; the link itself changed.
- **Group invites now sent via Resend, not Supabase's mailer:** `POST /groups/:id/invite` was using `auth.admin.inviteUserByEmail`, which routes through Supabase Auth's built-in email — rate-limited to a few/hour (`429 over_email_send_rate_limit`), so a whole class silently failed (0 auth users created, 0 `invitations` rows). Rewritten to `auth.admin.generateLink` (`invite`, falling back to `magiclink` for already-provisioned emails) to get the action link WITHOUT sending, then deliver a branded email through Resend. New `backend/src/lib/email.ts` (`isEmailConfigured`/`sendEmail`/`escapeHtml`, same transport as notifications). Requires `RESEND_API_KEY` + `NOTIFICATIONS_FROM_EMAIL` on a **Resend-verified domain** (the `onboarding@resend.dev` sender only reaches your own account email). Response shape unchanged (`invited`/`skipped_registered`/`failed`), so the invite UI + invited-date badges work without frontend changes.

## 2026-07-28 — Invite links burned by mail scanners (LAWS3850 incident)
**Symptom:** class reported no invitation email; re-inviting sent nothing; notification emails never arrived. Resend was healthy throughout (DKIM+SPF verified, all 36 invites **Delivered** 25 Jul; `rose.lawyer` shows "Partially Failed" only on the unused **inbound** MX record, which does not affect sending).

**Root cause 1 — scanner redemption.** We emailed Supabase's raw `action_link`, a **single-use GET**. UNSW's mail gateway link scanner fetched it on delivery and redeemed the token. Fingerprint in `auth.users`: all 35 students have `email_confirmed_at` == `last_sign_in_at` to the millisecond, 9–35s after `invited_at`, all inside one 2.5-minute window at 04:16 AEST, in send order. Students then got "link is invalid or has expired".
- **Fix:** `backend/src/lib/inviteLinks.ts` → `createAcceptLink(db, email, { setup? })`. Emails `/accept?token_hash=<properties.hashed_token>&type=invite|magiclink[&setup=1]` instead of `action_link`. New `frontend/src/app/accept/page.tsx` has **no `useEffect`** — it is inert on load, so a scanner GET is harmless; `supabase.auth.verifyOtp` runs only in the click handler. Used by both `POST /groups/:id/invite` and `POST /admin/invite`.
- `setup=1` routes to `/reset-password?setup=1` (now Suspense-wrapped, setup-aware copy, skips the 2.5s PASSWORD_RECOVERY wait when a session already exists). Group invites always pass `setup: true` — an existing-but-unclaimed account yields a *magiclink*, and without this the student would land in the app with no password.

**Root cause 2 — re-invites were a silent no-op.** `POST /groups/:id/invite` filtered targets with `loadProfileUsersByEmail`, but a DB trigger writes the `user_profiles` row the moment `generateLink` provisions the account — so after the first send every member looked registered (36/36 had rows) and `invited: 0`. Now uses `loadActivatedEmails` (matching `GET /:id`), plus `{ force: true }` in the body to re-send to **everyone** — required here because the scanner falsely stamped `email_confirmed_at` on all 35. UI: "Re-send to all" next to the invite button on Admin → Student groups (confirm dialog); `inviteGroup(groupId, force)` in `roseApi.ts`; audit detail gains `forced`.

**Not a bug — notification email.** `email_notifications` was **false for all 39** `user_profiles`; `sendEmailIfEnabled()` returns early on it, so no notification email had ever been sent. Opt in at Account → Features.

**If it recurs:** scanners that render JS and click buttons would still burn a token. Next escalation is emailing a 6-digit OTP (`properties.email_otp`) with no URL at all.

## 2026-07-30 — Kendry & Slate merged into Rose (Lovable retired)
K&S now runs from **https://rose.lawyer/firm** on the Rose Worker + Rose Supabase project.

- **`ks` schema** (`backend/migrations/20260730_01_ks_schema.sql`): 14 tables, RLS on all of them, 40 policies. Data migrated via a one-shot `extensions.http` pull from the old project: 8 profiles · 7 clients · 7 matters · 266 tasks · 423 assignments · 517 time entries · 265 events · 72 documents · 61 settings. **Recomputed `total_fees` matched the old cascade exactly on all 7 matters (zero drift).**
- **Trigger cascade replaced.** 27 row-level triggers (incl. duplicates firing `update_task_hours_from_assignments` twice) → statement-level AFTER triggers with transition tables calling `ks.recompute(task_ids, matter_ids)` once per statement. `ks.suppress_adjustment` GUC prevents self-retrigger. NB: Postgres forbids transition tables with `UPDATE OF <cols>`, hence the GUC guard on `tasks_after_upd_fn`.
- **Auth is real.** `ProtectedRoute` was a no-op ("No authentication required for demo mode") with 1 auth user and RLS off — that was the root of all 16 Critical findings. Now: one account per student across both apps, `ks.is_admin()` reads `public.user_profiles.is_admin`, `user_roles` (privilege-escalation surface) dropped.
- **Persona ≠ identity.** `ks.profiles` = fee earner (James, Aisha…); `performed_by` on tasks/assignments/time_entries/events/documents = the real student. Makes the time ledger attributable — feeds the Week-8 ethics exercises.
- **Provisioning.** `ks.matter_groups` (matter ↔ Rose `user_groups`) + `ks.matter_members` (matter ↔ `auth.users`). Triggers on `auth.users` insert, `user_group_members` change and `matter_groups` change call `ks.sync_user_memberships(email)`. Deprovisioning on user delete = FK cascade. Verified both directions live.
- **Same-origin = SSO.** `/firm` shares Rose's origin, so both apps use the same `sb-<ref>-auth-token`. Do NOT set a custom `storageKey` in `ks-frontend/src/integrations/supabase/client.ts`.
- **SPA fallback lives at `frontend/src/app/firm/[[...slug]]/route.ts`**, reading the shell via the Cloudflare `ASSETS` binding. Two approaches that do NOT work, both tried: a `_redirects` rule (Cloudflare rejects `/firm/* → /firm/index.html 200` as an infinite loop, and a splat there shadows real assets), and `fetch(origin + '/firm/index.html')` from the Worker (same-hostname subrequests don't reach the asset layer). There is deliberately **no** `/firm` rewrite in `next.config.ts` — `afterFiles` rewrites run before dynamic routes and would shadow the handler.
- **Build/deploy:** `Cutover K&S.command` at the repo root, or `npm run build` in `frontend/` (which now runs `build:firm` first). `date-fns` pinned to `^3.6.0` — `react-day-picker@8` peers v2/v3 and the calendar is used by MatterDetail + SystemPerformanceTab.
- **Still outstanding:** `ks_*` chat tools for Rose agents (the Week-8 workflows referenced the now-removed public MCP); edge functions `gantt-import-processor` / `rebaseline-processor` / `reset-processor` unported, so Gantt import and term reset don't work yet; instructor console; 11 npm vulnerabilities inherited from Lovable.

## 2026-07-30 (later) — Closing the two K&S merge gaps
Design: `docs/design/2026-07-30_ks-gaps-plan.md`.

### Read scope narrowed (instructor decision)
`backend/migrations/20260730_02_ks_scoped_reads.sql` — **applied**. Students now
read only their own matter(s), not the whole firm. `ks.can_read_matter()` is the
single test and equals the write test, because provisioning already grants
exactly "group matter + shared NexaCare". `clients`/`client_contacts` are
visible only via an accessible matter (else the CRM leaked the client book);
`matter_members` is own-rows-only. Deliberately still firm-wide: `ks.profiles`
(fee-earner directory — needed to render your own matter's assignments/rates),
`ks.knowledge_documents`, `ks.system_settings`.
**NB this changes Week-8 exercises that compare across matters.**

### Track A — `ks_*` agent tools (replaces the deleted public MCP)
- `backend/src/lib/chat/tools/ksTools.ts` (schemas) + `backend/src/lib/ks.ts`
  (queries) + handler in `toolDispatcher.ts` + `KS_TOOLS` in `streaming.ts`.
- Six tools: `ks_list_matters`, `ks_get_matter`, `ks_list_tasks`,
  `ks_time_ledger`, `ks_list_staff`, `ks_record_time_entry`.
- **The backend runs as service-role, so RLS does NOT apply.** Scope is enforced
  in `accessibleMatterIds()` / `assertMatterAccess()`. Any new K&S tool MUST go
  through those or the assistant becomes a way to read another group's data.
- `ks_record_time_entry` is in `WRITE_TOOLS` → approval-gated; re-checks
  membership after approval, validates the task belongs to the matter, and
  stamps `performed_by` with the real student (`user_id` stays the persona).
- Role allowlists in `agents/types.ts`: research/drafting get the full read set,
  drafting alone gets the write, verify gets none.
- `ks_time_ledger` surfaces `operator_name` — who actually booked an hour vs
  whose name it was billed under. That distinction is the Week-8 hook.

### Track B — edge functions
Was described as "Gantt import and term reset don't work". **Correction after
investigation:** every function was missing from the Rose project, but the
interactive paths all had Supabase-client fallbacks, so they degraded rather
than broke. Both `webhook-time-entry` call sites were `action: 'ping'` —
diagnostics, not the time-logging path (that always went through the client).
- **Deleted, superseded:** `time-entries`, `webhook-time-entry`,
  `batch-update-tasks`, and the old `mcp`.
- **B1 → Rose backend** (`backend/src/routes/ks.ts`, mounted `/ks`):
  `POST /ks/tasks/reorder` (validates every task id belongs to the matter, and
  only writes `order_position`) and `GET /ks/health` (replaces the ping; also
  reports the caller's K&S scope). Frontend calls them via
  `ks-frontend/src/lib/roseBackend.ts`.
- **B2 → four batch jobs re-deployed with `verify_jwt: true` + admin check**
  via `ks-frontend/supabase/functions/_shared/ksGuard.ts`. `reset-processor`
  and `hours-processor` deployed through the Management API; the two large ones
  (gantt-import 640 lines, rebaseline 652) deploy from the cutover script via
  the Supabase CLI (needs a one-off `npx supabase login`).
- **`hours-processor` was recovered from the old project** — it was live there
  but absent from the Lovable export, so it existed in exactly one place.
- **All four had `set_config('app.suppress_task_adjustment')` removed, not
  renamed.** That GUC belongs to the old 27-trigger cascade; the new schema
  uses `ks.suppress_adjustment`, managed inside `ks.recompute()`. Renaming
  would have suppressed nothing while the functions wrote aggregates the new
  triggers immediately recomputed.
- **Term reset scope narrowed:** `matters`/`clients`/`client_contacts` removed
  from `TABLES_TO_RESET`. They are the case study, and post-merge they cascade
  to `ks.matter_groups`/`ks.matter_members` — so an early reset date would have
  silently destroyed the group mapping and every student's provisioning.
- Stale references cleaned: `supabaseConfig.ts` still *asserted* the old
  project ref, and `Diagnostics.tsx` hardcoded old-project URLs.

### Still outstanding
`ks.jobs` table (job state is still JSON blobs in `system_settings`);
instructor console; `MatterDetail.tsx` split; the 35-concurrent-writer load
smoke-test; 11 npm vulnerabilities inherited from Lovable.

## 2026-07-30 — Week 9 teaching build (transformation & change management)
`docs/teaching/nexacare-whitegum/seed/week9.sql` + `WEEK9_RUNSHEET.md` +
`week9-library/`. Ten workflows, a 12-rule playbook, 5 clause templates,
4 reference notes and 7 persona documents.

- **Scenario:** implement the Week-8 client happy path on NexaCare as a 90-day
  pilot. Four behavioural asks (contemporaneous time, task status in-system,
  defined client touchpoints, visible matter plan) — no new software.
- **Evidence is real and verified against the live DB:** NexaCare 49 tasks /
  0 complete / all overdue · 650 est hours vs 27 recorded · 45 of 49 tasks
  with zero time · firm ledger 0 `manual` / 275 `adjustment` / 32 `auto-sync`.
  **Students are not told these** — workflow 1 makes them find them.
- **Workflow 5 is tabular**, 10 typed columns (`risk`, `duration`, `money`),
  one row per persona → the 7 persona docs must be uploaded as *separate*
  Library documents.
- **Workflow 9 (Kotter readiness review)** hard-marks the group's own plan
  against the eight *errors*; workflow 10 assembles + exports the pack and
  recommends the **Process report** over the Output report.
- The seed **deletes the superseded v1 stub** `Change plan — Kotter 8-step
  (W9)` (175 chars), guarded on no `tabular_reviews` referencing it.
- **Verified before shipping:** pglast (real PG grammar) parse of the whole
  file · all `$json$`/`$cols$` blocks parse as JSON · every target column
  exists · uncast jsonb literal in `INSERT…SELECT` probed live and accepted ·
  severities normalised to `low|medium|high` because
  `routes/playbooks.ts` `SEVERITIES` silently coerces anything else to
  `medium`.
- **`plan_template` is documentation only.** Nothing reads it except the
  `/compile` route that writes it — runs derive from `prompt_md` via the
  blueprint. Edit prompts, not plan templates.
- Workflows still need **sharing to the cohort in the UI** after seeding; the
  seed does not write `workflow_shares`.

## 2026-07-30 — Teaching content was invisible to the entire cohort
Found while actioning the Week-9 install. Everything seeded under the
instructor account was unreachable by students, silently — no errors, just
empty results.

| Content | Scoping | Was |
|---|---|---|
| Workflows | `user_id` OR `workflow_shares.shared_with_email` | **0 share rows** — no student had ever seen any workflow, W7/W8 included |
| Playbooks / clauses | `.eq("owner_id", caller)` | invisible |
| Knowledge base | `match_kb_chunks(match_owner := caller)` | invisible |
| Library docs | `.eq("user_id", caller)` | invisible (but see below) |
| Group project | `project_group_grants` (editor) | ✅ already correct |

**Fixes applied:**
- `seed/share_to_cohort.sql` — shares every instructor-owned workflow with
  every `user_group_members` email (792 rows created: 22 × 36, `allow_edit
  false`). **Re-run after every seed**; idempotent.
- `backend/src/lib/teachingContent.ts` — `listTeachingOwnerIds()`. Rule: a
  user in a `user_groups` row may READ the unfiled content of that group's
  `created_by`. Derived from group membership, not hardcoded, so a second
  instructor/course works unchanged. Returns `[]` for everyone else, and
  every call site treats `[]` as previous behaviour. Resolves the caller's
  email from `user_profiles` when not supplied (the tool dispatcher has no
  email, and all 36 group rows had a null `user_id`).
- Migration `20260730_04_teaching_content_visibility.sql` — adds
  `teaching_owners uuid[]` to `match_kb_chunks` and `match_clauses`.
  Additive; PostgREST resolves by argument NAME so the old overloads still
  work. **Applied.** Verified: a non-instructor uuid gets 0 rows without it
  and 5 with it.
- Read paths wired: `lib/playbooks.ts` (own copy wins over a same-named
  teaching one), `lib/clauses.ts`, `lib/knowledgeBase.ts`, `toolDispatcher`
  (lazy, cached per turn), `routes/playbooks.ts`, `routes/clauses.ts`.
  **Write paths untouched** — still `owner_id = caller`, so students
  duplicate rather than edit. Responses carry `read_only`; UI shows "Shared
  with your class" and hides delete.
- **`searchClauses` now always runs the keyword pass**, not just as a
  fallback. `match_clauses` requires `embedding is not null`, and clauses
  inserted by a seed script have no embedding — so every SQL-seeded teaching
  clause was invisible to `search_clauses` forever. (The 20 pre-existing
  clauses all have embeddings because they came through the CSV import route,
  which embeds; that's why this never showed up.)
- **Library documents deliberately NOT changed.** `ensureDocAccess` /
  `filterAccessibleDocumentIds` already admit docs linked into an accessible
  project, so the path is Admin → Documents → link the folder to the six
  group projects. Students see them in their matter, not in their Library tab.

### ✅ Both seeds RUN 2026-07-30 (via the Supabase connector)
- **week8_v2.sql** — 16 statements. Part 1 is eight plain `update workflows …
  where title = '…'` (NOT guarded inserts), so the 8 short prompts were
  genuinely replaced: 117–214 chars → 2,229–4,273. Part 2/3 inserted 4 new
  workflows + playbook + 12 rules + 5 clauses. **Those UPDATEs key on title
  alone, not `user_id`** — harmless now (one row per title) but a student
  duplicate with the same title would be overwritten. Live: 12 W8 workflows
  (11 assistant + 1 tabular).
- **week9.sql** — 14 statements. Live: 10 W9 workflows, 12 playbook rules,
  5 clauses; superseded stub deleted.
- **`severity: 'critical'` normalised to `'high'`** in the DB and in
  week8_v2.sql (4 rules). There is no CHECK constraint so it inserted fine,
  but `SEVERITY_STYLES` in `PlaybookManager.tsx` has no `critical` key (badge
  renders unstyled, select has no matching option) and `routes/playbooks.ts`
  would coerce it to `medium` on save. Emphasis moved into `notes`.
- **`share_to_cohort.sql` re-run after both** → 1,260 shares (35 workflows ×
  36 students, `allow_edit false`).
- Verified as a real student email: 35 workflows · 8 playbooks · 30 clauses ·
  15 KB chunks · 1 group project.

### 2026-07-30 — "no matters showing" follow-up
Two causes, both fixed:
1. **Account, not code.** `p.dombkins@unsw.edu.au` and `peter.dombkins@au.pwc.com` were `is_admin: false` with no `ks.matter_members` rows, so read scoping correctly returned nothing. All three Peter accounts are now admins. (Students get memberships automatically on invite acceptance; none exist yet.)
2. **Dead `'admin'` persona branch.** `MattersList.tsx` and `Dashboard.tsx` gated "see everything" / "Admin Controls" on `selectedProfile.id === 'admin'` — the synthetic persona removed during the merge. Never true, so instructors saw one persona's matters and the Admin Controls button was permanently hidden. Both now use `isAdmin` from `useAuth`.

**Design note:** `MattersList` filters matters by the *persona's* assigned tasks. That is deliberate and stays for students — RLS narrows to their own matter(s) first, so the persona filter only narrows within that. Admins bypass the persona filter only.

## 2026-08-02 — `/version` marker + K&S build output untracked
**`GET /version`** on the backend (unauthenticated) reports
`{commit, branch, deployed_at, started_at}` from Railway's
`RAILWAY_GIT_COMMIT_SHA`. Added because on 2 Aug there was no way to tell from
outside whether a backend change had reached production — `/health` only says
the process is up. Confirm a deploy with:
```
curl -s https://rose-lawyer-production.up.railway.app/version
```
and compare `commit` with `git rev-parse HEAD`.

**Frontend equivalent:** none needed — the Next build already serves
`/BUILD_ID`, and the decisive check for the assets-only failure is that a
Worker-rendered route returns 200 (`/library`) while a nonsense path returns
404. If both 404, the Worker has no script.

**`frontend/public/firm/` is now gitignored** and untracked (90 files removed
from the index). It is K&S build output staged by `npm run build:firm`, which
runs on every `npm run build` / `npm run deploy` / `Cutover K&S.command`, so it
regenerates from `ks-frontend` and never needs to be in git. Tracking it put
~100 hashed bundles into every diff and buried real changes.

## 2026-08-02 — THE REAL CAUSE: Cloudflare Workers Builds was deploying on push
The 31 Jul "assets-only Worker" outage recurred on 2 Aug after two pushes. My
31 Jul diagnosis ("almost certainly a bare `wrangler deploy`") was **WRONG**,
which is why the guard I added to `Cutover K&S.command` never fired — the bad
deploy never ran on Peter's machine at all.

**Actual cause.** A **Cloudflare Workers Build** was connected to
`pdombkins/rose_lawyer` and deployed on EVERY push, configured as:
| Setting | Value |
|---|---|
| Build command | **None** — so `opennextjs-cloudflare build` never ran, no `worker.js` |
| Deploy command | `npx wrangler deploy` |
| Root directory | **`/`** — repo root, not `frontend/` |
| Non-production branches | Enabled — any branch could deploy |

Builds completed in **0 seconds** (`started_at == completed_at`), the tell that
no build happened. Deployment history alternated perfectly: manual Wrangler
deploy (good) → git deploy (broken) → manual → git, all the way down.

**How to detect this without dashboard access:** the GitHub check-runs API.
`https://api.github.com/repos/pdombkins/rose_lawyer/commits/<sha>/check-runs`
listed `Workers Builds: rose-lawyer` (app `cloudflare-workers-and-pages`) and
`Supabase Preview`. Cloudflare's own Settings page also says
"Variables/Triggers/Logpush cannot be added to a Worker that only has static
assets" when the script is missing.

**FIXED 2 Aug:** Git repository **disconnected** in Cloudflare (Workers &
Pages → rose-lawyer → Settings → Build). Deploys are now manual only —
`npm run deploy` or `Cutover K&S.command`, both of which build properly.

**Also disconnected: Supabase GitHub integration on the OLD K&S project**
(`kjjjlawgemmqaxgawaoe`). It was pointed at `pdombkins/rose_lawyer` with
"Deploy to production" ON, i.e. a push to `main` tried to apply migrations to
the project we migrated OFF. It only ever failed ("Remote migration versions
not found in local migrations directory"), but the intent was live.

**Nothing automated now watches the repo.** Pushing is purely "save to GitHub"
plus the Railway backend redeploy. Cloudflare only ever deploys from a manual
`npm run deploy` / `Cutover K&S.command`.

**Git auth is now SSH, not a PAT** (2 Aug). `origin` =
`git@github.com:pdombkins/rose_lawyer.git`, key `MacBook Pro — mike-OSS`
(`SHA256:KRb9RfR1XYLMW5fJ9vVKYDcna+nqCZ5xQnT7xCzqnHg`). No expiry to manage.

**⚠️ Outbound port 22 is BLOCKED on Peter's network.** A plain SSH push gives
`Connection closed by <ip> port 22` — which looks like an auth failure but is
not (auth failure would be `Permission denied (publickey)`). Fixed with SSH
over 443 in `~/.ssh/config`:
```
Host github.com
  Hostname ssh.github.com
  Port 443
  User git
```
If a push ever fails this way again on a new machine, that is the cause.

## 2026-08-02 — Assistant created a DUPLICATE task instead of amending
Peter created "Doument review" on Group A: CloudTech, then said "set the due
date for this task". The assistant called `ks_create_task` a **second time**
and reported success. Two identical tasks, both reported as wins. The tool
description already said "use ks_list_tasks first to avoid duplicating an
existing task" — the model ignored it. **An instruction the model may skip is
not a control.**

- **Hard guard**: `assertNoDuplicateTask()` in `ksWrites.ts`. A create whose
  title already exists on that matter (case-insensitive) is REFUSED, and the
  error carries the existing task's id + status + due date so the model's next
  move is obvious. Scoped to the matter, so two groups may each have their own
  "Document review". Escape hatch `allow_duplicate: true` for the genuine case;
  the schema explicitly tells the model not to use it to work around the error.
- **Prompt**: new AMEND, DO NOT RE-CREATE paragraph at the top of
  `KS_SYSTEM_PROMPT` — a change to an existing record (including one created
  earlier in the same conversation) uses the matching `ks_update_*` tool; find
  the id with `ks_list_tasks` first if you don't have it; "creating a duplicate
  is a failure even when the tool call succeeds".
- **Confirmations now state the id.** `ksCreateTask` returns `… (id <uuid>). To
  change this task later, use ks_update_task with id <uuid>.`; `ksUpdateTask`
  lists the changed field names and says "No new task was created." The id was
  always in the returned row — it just never reached the visible answer, so a
  follow-up had nothing to bind "this task" to.
- Cleanup: duplicate `acd63bd1` deleted (verified first: 0 assignments, 0 time
  entries, 0 documents).

### Round 2 — the exact-title guard was defeated in one attempt
Re-run of the same request. The model silently corrected the typo
"Doument" → "Document", so `ilike` no longer matched and a third task was
created. A model tidying its own input is normal, so the comparison now
normalises (case, punctuation, spacing) and compares by **Levenshtein
similarity ≥ 0.85** over every task on the matter. Verified against a table of
cases: typo fix 0.933, plural 0.938, case+punctuation 1.000 all BLOCK;
"Document review" vs "Document Review and Organization" 0.469, vs "Document
collection" 0.579, "Draft SPA" vs "Draft share purchase agreement" 0.300 all
allow. Helpers `normaliseTitle`/`editDistance`/`titleSimilarity` in `ksWrites.ts`.

Also in that run: the request named **no due date**, yet the model set one —
carried over from its own earlier turn. New first paragraph of
`KS_SYSTEM_PROMPT`: WRITE ONLY WHAT WAS ASKED FOR IN THE CURRENT REQUEST;
"earlier turns are history, not standing instructions — and a date you stated
earlier is not evidence that the date was right."

`formatDueDate()` now renders confirmations as "Friday, 14 August 2026". The
server cannot know which Friday was meant, so naming the weekday is the only
defence: an off-by-a-week is obvious at a glance instead of arriving as an
unreadable `2026-08-14`.

### Round 3 — guard held; the model still merged its own history
The duplicate guard WORKED: the create was refused and the model called
`ks_update_task` with the right id. But in the same turn it overwrote two fields
the request had not mentioned — estimate 10 → **20** (it added to the existing
value instead of replacing it) and due date 7 Aug → **14 Aug** again.

- **Date is now a lookup, not arithmetic.** Two prompt attempts failed, so
  `todaySection()` emits the next occurrence of every weekday pre-calculated
  (`Friday = 2026-08-07`, …) and tells the model to read the table rather than
  compute. Verified it rolls correctly when today IS a Friday (then Friday =
  the following week). Same principle as the duplicate guard: replace an
  instruction the model can fumble with something it cannot.
- **`estimated_total_hours` now says REPLACES, not adds**, with the 10-vs-20
  case spelled out; `due_date` on update says never overwrite a date the user
  has not mentioned. (A stray duplicate `due_date` key crept into the
  updateTask schema while doing this — removed; params verified unique.)
- **⚠️ Peter's chat was still on `gemini-3-flash-preview`** at 11:55, after the
  allow-list change. Admins are exempt from `student_allowed_models` and the
  model is chosen per conversation in the UI, so the new defaults do not touch
  an existing chat. Switch the ModelToggle; students are unaffected.

### Admin: accepted invitations never cleared, and admins couldn't be removed
Two separate defects, both reported by Peter on 2 Aug.

**1. `invitations.accepted_at` HAS NO WRITER.** 0 of 38 rows had it set, because
nothing in the acceptance path touches the backend — `/accept` redeems the
token straight against Supabase in the browser. `GET /admin/invitations`
filtered on `accepted_at is null`, so every invitation ever sent showed as
pending forever, including `p.dombkins@unsw.edu.au`, who was simultaneously
listed as an active user and as a pending invite.
- Fixed by deriving the truth at read time from auth activation — the same
  signal `POST /groups/:id/invite` already uses — rather than adding a callback
  to the accept page, which would only have fixed invitations sent from then on
  and would still miss anyone signing in by another route.
- `loadActivationDates()` (new, in `lib/userLookup.ts`) returns email →
  activation timestamp; `loadActivatedEmails()` is now derived from it. Rows
  found accepted are stamped with the ACTUAL activation time, not `now()`, so
  the data converges and the next call is a plain read. Self-healing and
  retroactive.
- Live data backfilled by SQL as well, so it reads correctly without waiting
  for the deploy: 2 rows stamped, 36 genuinely still pending.

**2. The Remove button was hidden for every admin.** `admin/page.tsx` gated it
on `!user.isAdmin`, so an admin account could not be removed from the UI at
all — which is how `peter.dombkins@au.pwc.com` got stuck (provisioned 28 Jul,
never activated, `is_admin: true`, undeletable). The backend
`DELETE /admin/users/:userId` has only ever refused SELF-deletion, so the
frontend was the stricter of the two for no reason. Now gated on
`user.id !== signedInUserId`, with the id taken from the auth session
(`useAuth`) because the profile payload carries no id.

**Revoke already existed** — `DELETE /admin/invitations/:id` plus a "Revoke"
control on each pending row. It is small grey text at the right of the row,
which is easy to miss.

### Email is now DENY-BY-DEFAULT per notification kind
Peter: "turn off all email notifications from rose in relation to tasks (eg.
late tasks)", then "make run and review completions in-app notifications".

`EMAILABLE_KINDS` in `lib/notifications.ts` is the single decision point —
`notify()` mails only if the kind is in that set. **The set is now EMPTY: Rose
never emails a notification.** All five kinds (`agent_run`, `tabular_review`,
`deadline`, `regwatch`, `system`) raise the in-app bell only. To re-enable one,
add its kind to the set — that is the whole change. Centralised deliberately:
a kind added later cannot start mailing 36 students because someone forgot a
per-call flag. `skipEmail` still works as an extra per-call override and is
left set on the deadline sweep.

Rationale is volume, not preference: the case study ships 49 deliberately
overdue tasks (daily chasing mail), and a Week-8 session is several agent runs
and tabular reviews per student across 36 students.

**Invitations are NOT affected** — `POST /groups/:id/invite` and
`POST /admin/invite` send through `lib/email.ts` directly, not through
`notify()`. That path must keep working; it is how a student gets in.

**⚠️ `email_notifications` is now `true` for all 39 users** — CLAUDE.md
previously recorded it as false for all 39, so a default flipped somewhere.
That per-user opt-in is now the *second* gate, not the first.

All 58 existing `deadline` notifications belong to Peter's own account (he
created the list items) — no student has ever received one.

### "Why does the hyperlink truncate?" — it doesn't; but internal links opened a new tab
Checked `chat_messages` directly: every stored assistant message ends with the
complete `[Open the matter in Kendry & Slate](/workspace/dashboard/matter/…)`,
closing bracket included, and `MarkdownContent.tsx` puts no clamp or overflow on
anchors. The truncation was in the copy out of the browser, not in Rose.

Adjacent real defect found while checking: **every** markdown link rendered with
`target="_blank"`, so a Rose-internal href (`/workspace/...`, `/library`,
`/verify?report=…`) opened a new tab and reloaded the whole app — dropping the
user out of the shell, which is exactly what `/workspace` exists to prevent.
`MarkdownContent.tsx` now renders `href.startsWith("/")` through `next/link`
(same tab, client-side); external links keep `_blank` + `noopener`.
**Frontend change — needs `npm run deploy`, not just a push.**

### Gemini quota — free tier + preview models (both fixed, one needs Peter)
The same run failed twice with `429 … generate_content_free_tier_requests,
limit: 20`. Two separate causes, and the second is the one that would have bitten
even after paying.

1. **The key is on the API free tier.** Peter's **Google AI Ultra subscription
   does NOT fix this** — Pro/Ultra raise limits in the AI Studio playground and
   Build mode, not for an API key called from a backend. API quota is set by
   whether billing is enabled on the key's Cloud project. **Peter's action:**
   enable billing → Tier 1. NB enabling billing removes the free allowance for
   that project entirely; every call bills from the first token.
2. **Preview models stay capped at ~250 requests/DAY even on Tier 1.** All three
   defaults were preview ids. One workflow run is 10+ calls (blueprint,
   pre-flight, each step, each partner review), so 36 students would have burned
   a day's quota in minutes no matter what Peter paid.

**Changed (decision: keep Gemini, enable billing):** `DEFAULT_MAIN_MODEL`,
`DEFAULT_TITLE_MODEL` and `DEFAULT_TABULAR_MODEL` all → **`gemini-3.5-flash`**
(non-preview), with the reasoning written into `models.ts` above the Gemini
block so it does not get quietly reverted. `student_allowed_models` →
`claude-haiku-4-5, kimi-k3, claude-sonnet-4-6, gemini-3.5-flash` — both preview
ids dropped. All 39 `user_profiles.tabular_model` rows were storing
`gemini-3-flash-preview`; updated to `gemini-3.5-flash`. Preview ids remain in
`MODEL_REGISTRY` for one-off admin use.

### "next Friday" resolved a week late — and agents had NO date at all
Asked on Sunday 2 Aug, the model set the due date to Friday **14** Aug.
Australian usage: a bare weekday means the next one to occur, i.e. 7 Aug.
- The date block moved out of `contextBuilders.buildMessages` into
  **`todaySection()` in `chat/prompts.ts`**, and now spells out the weekday rule
  ("the NEXT occurrence … only the following week if the user says so
  explicitly") and requires the resolved date be stated in full so a wrong read
  costs one line to correct.
- **`buildRolePrompt` now includes it too.** The agent runtime never had the
  date — `buildRolePrompt` doesn't go through `buildMessages` — yet agent steps
  are exactly what create K&S tasks and calendar events from "due next Friday".
- Live data corrected: the surviving task's due date moved 14 Aug → 7 Aug.

## 2026-07-31 — rose.lawyer served the K&S site (assets-only Worker)
**Symptom:** `rose.lawyer/` returned the Kendry & Slate marketing shell,
`/library` 404'd, `/firm` was fine. Looked like the domain had been taken over
by the Lovable project we migrated off.

**Cause:** the deploy at 04:05Z shipped the `rose-lawyer` Worker with **no
script — assets only**. Rose is entirely Worker-rendered, so every page 404'd
and the only thing left at the root was the K&S app staged in
`frontend/public/firm`. Named exactly by `wrangler tail`:
`Cannot tail a Worker which only has assets [code: 100311]`.

**Not the cause:** DNS (still Cloudflare, `104.21.3.214`/`172.67.131.55`), the
domain, Supabase, or the Railway backend (`/health` → `{"ok":true}`
throughout). No other Cloudflare project had claimed the route. `git push` does
not deploy the frontend — there is no CI for it, only `Cutover K&S.command`.

**Fix:** `npx wrangler rollback 7a5ba7f2-…` (the 03:15Z version) restored the
script in seconds. Verified after: `/` and `/library` both serve `title: Rose`.

**Prevention (in `Cutover K&S.command`):** after the OpenNext build it now
asserts `.open-next/worker.js` is non-empty and refuses to deploy otherwise,
then smoke-tests `https://rose.lawyer/library` for a 200 after deploying and
tells you to roll back if not.

A clean `npx opennextjs-cloudflare build` was verified to emit `worker.js`
(2,278 bytes) with all 47 routes, so the build itself is sound — the bad
deploy almost certainly ran `wrangler deploy` directly, or deployed against a
cleared `.open-next`. **Use `npm run deploy` or the cutover script, never a
bare `wrangler deploy`.**

**NB the live site is currently the 03:15Z rollback**, which predates today's
frontend changes (`read_only` badges on shared playbooks/clauses,
`linked_folder_name` on the Shared badge). A fresh deploy picks them up.

## 2026-07-31 — Weeks 8 and 9 harmonised to one hour each
Peter: "this should only equate to an hour's worth of activity per week, and
for each week there should be only one folder/student guide/set of activities."
He was right — I had built a v2 Week-8 library alongside the v1 one and never
reconciled them, so Week 8 had two folders, two sets of reference material and
**12 workflows**; Week 9 had **10** and no student guide. An agent run with
partner review takes 5–10 min, so an hour is ~5 activities. Both weeks were
2–2.5× over and my runsheets hid it behind "for groups that move fast".

**Now, per week: one folder · one student guide · five activities.**

| Week 8 — Ethics, CX & EX (14 docs) | Week 9 — Change management (12 docs) |
|---|---|
| CX audit & scorecard | Change urgency — the evidence |
| Ethics scenario triage (tabular) | Guiding coalition & diffusion map |
| Team experience (EX) pulse | Change impact assessment (tabular) |
| Client happy-path map | Quick wins — 90 day plan |
| CX/EX remediation pack | Week 9 change pack |

- **12 workflows deleted** (7 × W8, 5 × W9), Peter's call. Prompts survive in
  `seed/week8_v2.sql` / `seed/week9.sql` if one is ever wanted back. Verified
  first that no `tabular_reviews` or `agent_runs` referenced them; 432 share
  rows cascaded away. Live: 5 W8 + 5 W9, 828 shares (23 workflows × 36).
- **Third folder, `Case file — NexaCare / Whitegum`** (6 docs): the leases,
  TSA schedule, MediTrax MSA and NexaCare MSA pdf are used by several weeks
  and were sitting inside the Week-8 folder, which is what made Week 8 look
  like it owned them. The empty `Week 8 - CX and EX` folder is gone. All
  three folders linked to all six group projects.
- **New student guides** `00-student-guide-week8.md` / `-week9.md` (+ .docx),
  written to the five activities with per-activity timings. The v1
  `Student_Guide_CX_EX_Week8.docx` describes activities that no longer exist —
  **still needs deleting from the Library**, and both new guides still need
  uploading: rose.lawyer was returning an error page when I tried.
- Runsheets rewritten to the five-activity hour; `WEEK8_v2_RUNSHEET.md`
  renamed `WEEK8_RUNSHEET.md` (there is no v1 to distinguish from any more).

## 2026-07-31 — Assistant now confirms K&S writes (and knows what day it is)
Peter: after creating a task the assistant showed "Completed in 6 steps" plus a
reasoning trace and nothing else — no statement, no link, no way to tell a
silent success from a silent failure. Three fixes.

**1. The system prompt had NO DATE.** That is why the transcript shows six
steps of the model triangulating "today" from task due dates and ledger
entries before guessing. `contextBuilders.ts` now appends
`TODAY: <weekday> <date> (<iso>), Australia/Sydney` plus an instruction to
resolve relative dates from it and **never** infer the date from data it has
read — matter dates are scenario data, not today. This alone removes most of
the flailing on "due next Friday".

**2. Writes return a link.** `ksMatterLink(matterId)` →
`/workspace/dashboard/matter/<id>` (the Rose shell path, NOT `/firm`, which
would drop the user out of the sidebar). Every one of the 13 write functions
now returns `{ ...row, link, confirmation }` so the model has a real URL and a
ready-made sentence rather than inventing either.

**3. `KS_SYSTEM_PROMPT`** in `chat/tools/ksTools.ts`, spliced into both
branches of `buildSystemPrompt()`. Requires the final answer to state what
changed in ordinary prose outside any reasoning, quote back the specifics
(title, assignee, hours, due date), use the tool's `link` verbatim as a
markdown link, and say so plainly when a write FAILED rather than describing
an intended action as though it happened. Also explains the append-only rule
so a refusal on NexaCare is reported, not retried.

Note `npx tsx` cannot transform in the sandbox, so the prompt assembly was
verified statically (both branches of buildSystemPrompt include the section)
rather than by executing it.

## 2026-07-31 — Admin model allow-list now binds every non-admin, everywhere
Peter asked me to confirm the Admin → allowed-models setting applies to all
non-admins on all features. It did not, in two ways. Both fixed.

**1. It was keyed on group membership.** `isRestrictedStudent()` was
`!isAdmin && listUserGroupIds().length > 0`, so any user added outside a
`user_group` was silently unrestricted — and every account is groupless
between creation and being added to a group. Now simply `!isAdmin`.
`listUserGroupIds` import dropped from modelAccess.ts.

**2. The workflow machinery bypassed the list entirely.**
`blueprintModel()` and `/compile` called bare
`resolveModel(null, DEFAULT_MAIN_MODEL)`, and `routes/workflows.ts` created
agent runs with `model: null`, so the executor fell back to
`DEFAULT_MAIN_MODEL` unchecked — **every step and every partner review of a
workflow run**. Now: `blueprintModel()` and `/compile` use
`resolveModelForUser`, the run stores the resolved model, and
`executor.ts` clamps again at run time (so a run recovered after a restart, or
created before the list changed, cannot keep calling a removed model).

**Benign until now only by luck:** `DEFAULT_MAIN_MODEL` is
`gemini-3-flash-preview`, which happens to be in the live list. Remove it and
every Week-8/9 workflow would have kept calling it.

**I was wrong about one thing** when I first reported: the per-user
title/tabular preference IS enforced on write — `routes/user.ts` ~589 returns
403 via `allowedModelIdsForUser`. It is enforced on read too
(`userSettings.getUserModelSettings`). No change was needed there.

**Enforced surface, verified by grep — every path that reaches an LLM:**
assistant + project chat (`runLLMStream`), agent runs from /agents, agent runs
from workflows, blueprint / pre-flight / edit-with-AI / compile, partner
review, tabular generate + Tabular Ask, exports AGLC restyle, Deep-verify
assertion check. The only remaining bare `resolveModel()` calls are in
`routes/user.ts` for displaying and validating stored preferences; neither
reaches a model.

Live state: 3 admins exempt, 36 non-admins restricted, 0 stored preferences
out of policy. Allow-list = claude-haiku-4-5, kimi-k3,
gemini-3.1-flash-lite-preview, claude-sonnet-4-6, gemini-3-flash-preview.

## 2026-07-31 — Rose agents/workflows/chat can now CHANGE K&S matters
Peter: "I want the agents, workflows and libraries in Rose to directly
interface with and change the tasks, time recording and other aspects of K&S
matters." Scope chosen: **everything**; on the shared matter, **own rows only**.

`backend/src/lib/ksWrites.ts` — 13 new write functions, all approval-gated:
tasks (create/update/delete), assignments (assign/unassign), time
(update/delete — record already existed), calendar (create/update/delete),
`ks_update_matter`, matter documents (add/delete). Read the header before
touching it; three rules carry the safety.

- **Backend is service-role, so RLS does not apply.** Every path calls
  `assertMatterAccess()`. `assertMatterWritable()` = membership + "is this the
  shared matter"; `assertRowWritable()` = the row-level guard.
- **Shared matter is APPEND-ONLY.** NexaCare (`shared_teaching`) is worked by
  36 students against the same 49 tasks. Anyone may add; only the creator may
  change or delete. **Fails closed**: all 49 seeded tasks and 23 seeded time
  entries have `performed_by IS NULL`, so `performed_by !== userId` rejects
  them and the Week-9 evidence base stays reproducible. `ks_update_matter`
  refuses the shared matter outright — matter-level fields aren't row-owned,
  so the ownership rule can't protect them.
- **⚠️ FK TRAP, cost me a full break:** `performed_by` → `auth.users`, but
  `tasks.created_by`, `tasks.assigned_to`, `calendar_events.created_by`,
  `documents.uploaded_by`, `time_entries.user_id` and
  `task_assignments.user_id` all → **`ks.profiles` (the personas)**. Putting an
  auth user id in any of them violates the FK and the write fails outright.
  First version set `created_by: userId` and would have failed on every task
  create. Now: the assignee persona, or null.
- Role allowlists (`agents/types.ts`): **drafting** gets all 13; **intake**
  gets only create-task/assign/create-event; **research, review, verify stay
  read-only**. All 13 in `WRITE_TOOLS`, so any plan containing one stops at the
  approval gate.
- `streaming.ts` needed no edit — it already spreads `...KS_TOOLS`, so schemas
  become chat-available automatically.
- **Verified live end to end** (create → guard → recompute → cleanup, no
  residue): append to shared matter OK; seeded row blocked; own row allowed;
  a 3h @ $600 entry moved matter fees 151,615 → 153,415 and back, so the
  statement-trigger recompute chain fires correctly from these writes.

## 2026-07-31 — K&S runs INSIDE Rose's app shell
First attempt was a Rose side panel on the matter page. Peter rejected it:
"there isn't access to all Rose features, and it isn't integrated enough."
He was right — a 680px drawer can only ever surface 3 of Rose's 12 features.
**The panel is deleted.**

**The real problem:** `/firm` is a Route Handler serving the K&S SPA shell from
Cloudflare's asset layer, deliberately OUTSIDE the `(pages)` layout. So
crossing into K&S left Rose's React tree and took `AppSidebar` with it.

**The fix — invert the nesting.** `frontend/src/app/(pages)/workspace/[[...slug]]/page.tsx`
frames `/firm` from inside the `(pages)` layout, so Rose's twelve-item sidebar
stays on the left while a lawyer works a matter and every Rose feature is one
ordinary client-side push away.
- **Why a wrapper path and not nesting `/firm` itself:** the K&S bundle is
  built with `BrowserRouter basename="/firm"`, so its router only matches
  paths under /firm. A page at /firm would shadow the URL the frame must load.
  /workspace frames /firm — no change to the K&S build or the asset route, and
  `/firm/assets/*` still hits Cloudflare before the Worker.
- **URL sync:** `ks-frontend/src/components/RouteBridge.tsx` posts
  `{type:'ks:route', path}` on every route change; the host mirrors it with
  `replaceState`, so refresh and deep links land where you were. The host
  accepts same-origin messages only and rejects any path not starting `/firm`.
- **Direct hits bounce:** landing on `/firm/...` unframed redirects to
  `/workspace/...`, preserving the path — otherwise you get bare K&S with no
  way back, which is the whole bug.
- **`iframe src` is set once** (useState initialiser). Re-deriving it per
  render would reload K&S and lose its state on every host re-render.
- K&S's marketing `Header` returns null when framed (`lib/isFramed.ts`) so
  there aren't two navs stacked. Dashboard pages have their own headers and
  are unaffected.
- Sidebar item now `/workspace`, and `isExternalApp` is gone — every sidebar
  entry is a Rose route again.
- `sandbox` omits `allow-top-navigation`: nothing in K&S can navigate Rose away.

### Three RLS/grant defects found while building the (now deleted) panel — migration `20260731_02`
Kept, because they were real. `ks.matter_projects` shipped in `20260731_01`
with **no RLS and no grant** — nothing had read it as a user before, only
triggers as owner.
1. RLS enabled (every other ks table has it).
2. `grant select … to authenticated` — RLS picks ROWS, it does not grant table
   access. Without it the panel dies with "permission denied for table
   matter_projects".
3. The first policy tested the matter only, so every student could read all six
   NexaCare mapping rows and the panel's "take the first" pointed five of six
   students at another group's project. Now also requires
   `ks.is_in_group(group_id)`. New helper `ks.is_in_group()` is SECURITY
   DEFINER and matches by uid OR email, like `lib/groupAccess.ts`.
Verified live, one student per group: each resolves NexaCare to their own
group's project.

## 2026-07-31 — A Rose project for every K&S matter (`ks.matter_projects`)
Migration `ks_matter_project_sync` (**applied**) + mirrored in
`backend/migrations/20260731_01_ks_matter_project_sync.sql`.
- `ks.matter_projects (matter_id, project_id, auto_created, group_id)` maps a
  matter to its Rose project(s). Many-to-many on purpose: NexaCare is worked by
  all six groups and already had six per-group Rose projects holding real work.
- `ks.sync_matter_project(matter_id)` is the whole thing, idempotent: ensure a
  project, keep its name current, and make `project_group_grants` equal
  `ks.matter_groups`. Triggers on `ks.matters` (insert / rename / delete) and
  on `ks.matter_groups` (insert / delete).
- **Access needs nothing new.** `project_group_grants` + `groupAccess.ts`
  already resolve group membership by email, so a student reaches exactly the
  projects for their matters.
- **`group_id` pins a project to one group.** The first version cross-joined
  every mapped project with every group on the matter → all six groups got
  access to each other's NexaCare workspace. Caught in verification, live ~2
  minutes, no student signed in. If you ever add a second multi-project matter,
  set `group_id`.
- **Delete is deliberately partial:** only `auto_created` projects are removed.
  The six NexaCare projects are mapped `auto_created = false` so no trigger can
  discard the cohort's chats and tabular reviews. Make it unconditional only if
  Peter asks.
- Verified live: create → project + one correct grant; rename → renamed;
  delete → project and grants gone, no residue. 12 projects / 7 matters.

## 2026-07-31 — Teaching documents actually uploaded (and why they weren't before)
**31 Library documents now live**, uploaded through the Rose UI by driving
Peter's browser (Claude-in-Chrome `file_upload`). Previously only 8 were there —
the 23 Week-8/Week-9 files I had generated as .docx had never reached Rose.
I could not upload them from the sandbox (no network to rose.lawyer, R2 or
GitHub — DNS fails), told Peter it needed the UI, and then **wrongly marked the
task complete**. The browser route was available the whole time.

**Closed out 31 Jul (after the Worker rollback):** both new student guides
uploaded and indexed to the KB, filed into their week folders, and the stale
`Student_Guide_CX_EX_Week8.docx` **deleted** — it described seven exercises
that no longer exist. Final Library state: `Case file — NexaCare / Whitegum`
(6) · `Week 8 — Ethics, CX & EX` (14, incl. guide) · `Week 9 — Change
management` (12, incl. guide). All three linked to all six group projects.

- Folders + links done in SQL rather than drag-drop: `Week 8 - reference &
  scenarios` (12 docs), `Week 9 - change management` (11), plus the existing
  `Week 8 - CX and EX` (8). All three linked to all six group projects via
  `library_folder_project_links`.
- **KB indexing has no UI.** `POST /library/:documentId/index` exists in the
  backend but `roseApi.ts` has NO caller — the "index to knowledge base" step in
  the runsheets was never actionable. Ran it for the 8 reference notes by
  calling the endpoint from the page with `javascript_tool` + the session token.
  KB is now 13 documents / 55 chunks, all embedded (was 5 / 15).

### Library folders do NOT appear in project documents — confirmed, by design
Linked documents arrive **flat** in a project, badged "Shared". Verified live on
Group C: all 31 documents present, no folders. Cause: `library_folders` and
`project_subfolders` are different tables, and a linked document is ONE row
shared across six projects — its single `folder_id` cannot be in six different
project subfolders at once. Fix (not yet built): have
`loadLinkedDocumentsForProject` return the source Library folder name and have
DocTable render linked docs grouped under a read-only virtual folder.

**DONE 2026-07-31.** `loadLinkedDocumentsForProject` returns
`linked_folder_name`; `DocTable.tsx` groups linked documents under **virtual
folders** named after the source Library folder — read-only (no rename, drag,
delete), collapsed by default, with a "Shared" badge and a document count.
- The ~360-line document-row JSX was extracted verbatim from the
  `childDocs.map()` body into `renderDocumentRow(doc, depth)` so the same row
  renders inside a virtual folder. Behaviour unchanged; only the call site
  moved. tsc + eslint clean.
- Expansion state key is `linked:<folder name>` in the existing
  `expandedFolderIds` set. Real folders are auto-expanded on load by the
  effect at ~line 622; virtual ones deliberately are not.
- Grouping applies at the project ROOT only (`parentId === null`), which is
  where linked docs land — a linked doc has no `folder_id` in this project.

**Library sort is alphabetical by default.** `sort` already defaulted to
name/asc but both sort paths were gated on `enableHeaderFilters`, which only
`LibraryWorkspace` sets — so documents came back in insertion order in the
Library *and* in projects. Both gates removed: `filteredDocs` sorts whenever
`sort` is set, and the folder `nameMultiplier` no longer checks the flag.
Folders and documents are now ascending alphabetical everywhere unless the
user sorts otherwise.

## 2026-07-30 — `ks.matters.shared_teaching` (NexaCare exempt from the persona filter)
The persona filter matched on `tasks.assigned_to`, a single-owner column. On
NexaCare that column is almost empty: **Mia Rossi owns 0 tasks and holds 27
task_assignments; Aisha Rahman owns 0 and holds 24**; only Bentley (2) and Chen
(1) own anything. So selecting Rossi or Rahman hid the shared case study — the
two personas the Week-9 change impact assessment is built around.
- Migration `ks_shared_teaching_matter` (**applied**): `ks.matters.shared_teaching
  boolean not null default false`, true for NexaCare.
- `MattersList.tsx`: the two persona branches collapsed into one `.or()` —
  `shared_teaching.eq.true` always, plus `lead_partner_id` for partners, plus
  the persona's task matters. Never returns early on an empty task list now.
  **Widens nothing**: RLS has already narrowed to matters the student is a
  `ks.matter_members` of; this only stops a UI filter hiding a readable matter.
- Verified per group × persona: every persona now sees NexaCare.
- **Known data quirk, left alone:** Group E's own matter has no Aisha Rahman
  tasks, so a Group E student acting as Aisha sees NexaCare only. That is the
  seeded resourcing, not the filter.
- Requires the `/firm` rebuild (`Cutover K&S.command`) to reach students.

## 2026-09-18 — Invite links dead again, this time from a too-short Auth OTP expiry (T3 2026 cohort)
Different failure mode from the 28 Jul scanner incident, same symptom: a student
(Michelle Nguyen) reported "Email link is invalid or has expired" on `/accept`.

**Scale:** the entire T3 2026 LAWS3850 cohort — 35 students across Groups A-F,
invited in a single ~2-minute batch at 2:56am AEST on 17 Sep. **0 of 35 had
`email_confirmed_at` set** ~17h later — not the scanner-burn fingerprint (that
sets `email_confirmed_at`/`last_sign_in_at` falsely; here both were genuinely
null), so `token_hash` + inert `/accept` page from the July fix worked as
designed. The token itself had simply expired before anyone clicked it.

**Root cause:** `inviteLinks.ts`'s comment claimed "Supabase default 24h for
invite/magiclink" — never actually verified against this project's Auth
config. The real "Email OTP Expiration" setting (Dashboard → Authentication →
Providers → Email) was well under 24h, while `/accept`'s error copy still told
students "links expire after 24 hours." Students trying more than ~1h after
send got a genuine GoTrue `otp_expired` rejection, worded by us as if it
shouldn't have happened yet.

**Fix (18 Sep):** Peter set Email OTP Expiration to `86400` (24h) in the
Supabase dashboard for Rose.Lawyer (`vmdswdlkaxlklgvsvuqi`) — no MCP tool
here can read or write that setting, it's Management-API/dashboard only.
`inviteLinks.ts` comment corrected to stop asserting an unverified default.
**Not yet fixed structurally:** nothing enforces the Auth config staying in
sync with the "24 hours" hardcoded into `accept/page.tsx`'s error copy — a
future dashboard change silently desyncs them again exactly like this did.

**Outstanding:** all 35 T3 2026 students' existing tokens are dead regardless
of the new setting — they need a fresh re-send (Admin → Student groups →
"Re-send to all", one click per group × 6, or `force: true` via
`POST /groups/:id/invite`) before they can activate.

## 2026-12-20 — Mike sync, batches 1 and 2 (design: docs/design/2026-12-20_mike-sync-features_design.md)
**Batch 1 (943f9ed):** M02 MCP redirects re-validated hop by hop (`lib/mcp/client.ts` `guardedFetch`); M03 bounded parsing in a worker thread (`lib/extraction/`, `extractIsolated`, env `EXTRACTION_CONCURRENCY`/`_TIMEOUT_MS`/`_HEAP_MB`); M01 credential last-use + **students'** unused keys/connectors deleted after 30 days, warned at 23 (`lib/credentialSweep.ts`, `CREDENTIAL_SWEEP_DISABLED`). **Admins' keys are never deleted.**
**Batch 2:**
- **M09** `document_versions.textless_page_count`, measured at upload; amber "!" in DocTable + side panel.
- **M05** `storage_object_hashes` (SHA-256 recorded in `uploadFile`, so in-place rewrites are covered). `GET /projects/:id/export-manifest` (`lib/integrityManifest.ts`) — every version's hash + tracked-change trail + canonical `manifest_sha256`. **Unsigned by decision**: detects accidental change, not deliberate tampering. Project menu → "Download integrity manifest". Missing hashes (older uploads) are computed from R2 on first manifest and stored.
- **M07** `cite_sources` tool (`chat/tools/citeSourcesTool.ts`), handled inside `streaming.ts` runTools (not the dispatcher); always offered, including to allowlisted agent roles. One quote per ref; case law refused with a pointer to `verify_citation` (Jade/AustLII chain untouched). Unbacked `[N]` markers trigger ONE invisible follow-up step offering only `cite_sources` (cost source `citation_followup`). `<CITATIONS>` kept as fallback.
- **M08** `chat/verifyCitations.ts` — exact → case/whitespace → punctuation-tolerant; `verified`/`repaired` (exact excerpt substituted, `original_quote` kept)/`unverified`. Unreadable document = no verdict, not "unverified". Amber pill + note in the Citations block. **Not yet applied to tabular cell citations** (they use `buildCitations`).
- Migration `20261220_02_integrity_textless.sql` — **applied**.
**Batch 3 — M04 Privacy & Data** (`lib/privacyData.ts`, `AllDataSection.tsx` on Account → Privacy & Data):
- `GET /user/data-summary` (counts + `instructor` flag) · `GET /user/export-all` (ZIP of JSON, built on request — not background; doc links signed 24h; credentials metadata only) · `GET /user/export/:feature` (projects|library|knowledge|workflows) · `DELETE /user/data/:feature` (library|knowledge|workflows|agent-runs|ks-time) · `DELETE /user/data` (everything, account kept). All MFA-gated and audit-logged.
- **Instructor accounts (created any `user_groups` row) get 403 on every bulk delete** — their rows are the class's teaching content.
- K&S: only `ks.time_entries` with `performed_by = caller` are deleted (seeded rows are NULL so never match). **Tasks are not deleted** — a task delete cascades to everyone's time on it.
- Dangling FKs cleared first: `list_items.document_id`/`agent_run_id`, `tabular_reviews.workflow_id` → null.
**Batch 4:**
- **M14** `user_profiles.response_style` jsonb + `response_language` (default `en-AU`). `lib/responseStyle.ts`; lines injected by `getOrgContextForUser` after org/project context, before personal context (so the context block is now always present). Account → Features → Response style. Admin cohort default NOT built.
- **M11** `GET /library/:kind?limit=&cursor=` keyset on (created_at, id), `next_cursor`. Without `limit` returns everything (pickers rely on it). LibraryWorkspace pages at 100, loads more on scroll, and loads all remaining pages when a search is typed. Linked-folder docs in projects not paginated.
- **M13** `lib/quoteMessage.ts` (`> excerpt` / `> Note: …` leading blockquote — no storage change), `QuoteSelectionMenu.tsx` (Copy / Ask / Annotate and ask on selections inside `[data-quote-source]`), pills in composer + UserMessage. Assistant + project chat; tabular chat not wired.
- **M10** `tabular_reviews.run_id/run_status/run_started_at`. Generate claims the review atomically (409 `run_in_progress`; a 30-min-old "running" claim is taken over), processes docs in a pool (`TABULAR_DOC_CONCURRENCY`, default 6), checks the run before each new doc and drops stale cell writes. `POST /tabular-review/:id/pause`; Resume = Run again (only unfinished cells). Rows grouped by project subfolder / Library folder name (`folder_name` on GET), collapsible.
- Migrations **applied**: `20261220_03_response_style.sql`, `20261220_04_tabular_run_control.sql`.
- Also: `DELETE /user/projects` now 403s for instructor accounts (was able to delete the six group projects).
**Batch 5:**
- **M06** `edit_document` now takes four lists — `edits`, `insert_paragraphs` (anchor/position/text/format_like), `delete_paragraphs`, `format_text` — parsed by `chat/tools/editDocumentArgs.ts` and applied by `lib/docxEditEngine.ts` (Mike 7b93e3ea, headless `@docx-editor.dev/core` **pinned 2.37.0**, Apache-2.0). Falls back to the XML rewriter (`docxTrackedChanges.ts`, now upstream's version) when the engine refuses a package. `document_edits.w_ids text[]` + `op`; accept/reject uses `resolveDocxRevisions` when `w_ids` is set (a paragraph's words and mark go together). Type shim `src/types/docx-editor-core.d.ts` (moduleResolution "node" ignores package exports). Tested on MediTrax_MSA_Extract.docx: replace/insert/delete/format all via engine; accept and reject of an inserted paragraph both correct. Phase 2 (EigenPal viewer + undo replay) not built.
- **M12** `?side=<chatId>` on `/assistant/chat/[id]` (`SideBySideChats.tsx`): "Side by side"/"Load chat" picker, drag divider (25–75%), mobile switcher. Each column keeps its own document panel (not shared). Project chat page not wired.
- **M15** `user_profiles.dark_mode`; Account → Features → Appearance. `.dark` remaps Tailwind's neutral palette variables in globals.css (no per-component `dark:` classes); `[data-keep-light]` (wrapped round Docx/Pdf/Spreadsheet/Pptx views in LazyViews) restores light for documents. Inline head script applies `localStorage['rose-theme']` before paint. K&S follows via RouteBridge watching the host's root class. Hardcoded rgba/hex glass styles won't invert.
- Migrations **applied**: `20261220_05_document_edits_engine_ids.sql`, `20261220_06_dark_mode.sql`.

## 2026-12-21 — Follow-ups F1–F4 (design: docs/design/2026-12-20_mike-sync-followups_design.md)
- **F1** `lib/tabular/verifyCellCitations.ts`: every `[[page:N||quote:…]]` in a cell's summary/reasoning is checked against the document text in `writeCell` (generate) and `/regenerate-cell`; near-misses repaired in place; `citation_checks` + `citations_unverified` on the cell content JSON. **Flag never changed** (Peter). Tabular-chat `tabular_citation` annotations gain `verification` (quote vs the cited cell's summary). UI: amber pills (cell, side panel, review chat), amber corner dot on the cell, Excel export adds "Quotes not found in source" only when any exist. Existing cells are checked on next regeneration.
- **F2** Review chat: `QuoteSelectionMenu` + `QuotePill` in `TRChatPanel` (quotes lifted into the panel, passed to `TRChatInput`); expanded cell (`TRSidePanel`) offers "Ask in chat" → `TabularReviewView.chatQuote` → opens the chat with the quote and a "Column — Document" note.
- **F4** `user_groups.response_defaults/response_locked/response_defaults_updated_at` + `app_settings.response_defaults`. `resolveResponseSettings()` in `lib/responseStyle.ts`: locked group default > user's own > group default > org default > en-AU (style per key). `responseLanguage` null now means "class default". `GET /user/profile` adds `responseDefault {language, style, source, groupName, locked}`. Admin: `PUT /groups/:id/response-defaults`, `PUT /groups/response-defaults/all` (creator's groups), `responseDefaults` on `/admin/settings`. UI: Student groups → "Class response style"; Admin → organisation default; Account → Features shows "Class default (…)" and greys out when locked.
- **F3** Project chat `?side=<chatId>`: picker limited to the project's own chats; side column after the assistant column. `sharedPanel.tsx`: host owns the document panel; `ChatView panelRole="guest"` sends opens to it (project page adapts tabs to its `openTab`). Standalone assistant page uses the same provider (main ChatView = host). `ChatView` gained `projectId`.
- Migration **applied**: `20261221_01_group_response_defaults.sql`.
- **F5 stage 1** — Word documents render through the engine (`@docx-editor.dev/core|react|fonts` **2.37.0**, same version as the backend engine — keep them in step). `components/shared/views/DocxEngineView.tsx` is now what `LazyViews.DocxView` loads (still wrapped in `[data-keep-light]`): read-only `DocxEditor` (`mode="view"`, no chrome/menu/rulers), tracked changes shown natively, citation quotes painted via `findDocxQuote` (`docxQuoteSelection.ts`, from Mike 7b93e3ea), an edit opened from a card activated by `w:id`. **Falls back to the old docx-preview `DocxView` with the same props** on parse error, open failure or engine error. Accept/Reject stays in the existing TrackedChangeHeader above the document. Engine is client-only (verified absent from the server bundle). Stage 2 (apply the assistant's edit in place via the engine's replay, no reload) not built.
- **Fix (21 Dec) — M03 extraction worker never ran in production.** Railway's start doesn't carry tsx's loader into worker threads, so Node parsed `worker.ts` natively and its extension-less imports failed (`Cannot find module '/app/src/lib/docxTrackedChanges'`); every isolated parse since batch 1 silently fell back to in-process. Now the worker starts through `src/lib/extraction/worker-entry.mjs`, which calls `register()` from `tsx/esm/api` itself. Reproduced and verified with a plain-node parent (old: the exact production error; new: OK). **Check after any change to how the backend starts:** `[read_document] isolated … failed` in Railway logs means the worker is down.
- First real engine edit (21 Dec, Lease_Extract_Parramatta_NSW.docx, Group C): `replace` 14→21 and `insert_paragraph` (2 w_ids) both via the engine. Viewer now uses `reviewDisplayMode="all-markup"` (the default simple markup hid deletions). Prompt + `insert_paragraphs` schema now distinguish automatic numbering (type no number) from hand-typed numbering visible in read_document (type the next number, e.g. "11.6 ", and renumber later clauses) — the first edit left the new clause unnumbered.
- **F5 stage 2 — edits applied in place.** `runEditDocument` returns the engine replay (`steps`, `text_digest`, `base_sha256` of the bytes edited, `result_sha256` of the new file); it rides on the live `doc_edited` SSE event only (not persisted — design said store on the version; not needed for a live viewer). `useAssistantChat` registers it in `lib/docxReplayRegistry.ts` by version id. `DocxEngineView`: the mounted document only changes on a real reload; when the version changes and the open bytes' SHA-256 equals the replay's `base_sha256`, it switches the editor to edit mode, runs `replayDocEdit` (`docxReplay.ts`, from Mike 7b93e3ea), checks the text digest and revision ids, switches back to view. Any mismatch or refusal → normal reload. Accept/reject still reloads (refetchKey).
- **Fix (21 Dec) — Word viewer crashed the page.** `reviewDisplayMode="all-markup"` throws "reviewDisplayMode requires a review module" unless `modules` includes one. Added `lib/docxReviewModule.ts` (from Mike 7b93e3ea, public core API only: `collectReviewItems`, `revisionItemsOf`) and pass `modules={docxModules}`. Without it `getReviewItems` was also empty, so edit-card activation could not have worked. `DocxEngineView` now wraps the editor in an error boundary (`EngineBoundary`) that falls back to docx-preview on any render-time throw — a viewer failure must never take the page down.
- **Fix (21 Dec) — open documents never followed assistant edits.** Neither the project chat page nor `ChatView` moved an open tab to the edit's new version (only "View" on the card did), so stage 2's replay was never triggered. `hooks/useNewDocEdits.ts` fires once per edit that arrives after the chat's history has loaded; both pages move the matching open tab to the new `versionId`.
- **Reject = tracked reversal (Peter, 21 Dec 2026).** Rejecting an engine-made change (has `w_ids`, op `replace` or `insert_paragraph`) no longer deletes it: `lib/editReversal.ts` accepts the change, then the reviewer authors (display name / email) a tracked counter-change — words: worked out by diffing the accepted vs rejected paragraph text (the engine's own deleted/inserted text is the minimal diff, e.g. "3"→"4", too short to locate); paragraph: tracked paragraph deletion. Stored as a `document_edits` row `op = "reversal"`, `reverses_edit_id` → the assistant's change (migration `20261221_02_document_edits_reversal.sql`, applied). Response carries `reversal`; `routes/chat.ts` attaches it to annotations on reload. EditCard shows "Your reversal" with **Accept reversal** (original final) / **Keep assistant wording** (reversal rejected → the assistant's change set to `accepted`). A reversal is rejected plainly (no reversal of a reversal). Paragraph deletions, font changes and pre-engine edits fall back to a plain reject. Tested on the MSA: replace and word-deletion reversals, paragraph reversal, both finalise and undo.
- **Fix (21 Dec) — viewer never re-read the file after accept/reject.** Neither chat page reloaded the open document (project page had it deliberately disabled; the docx-preview viewer patched its DOM instead). `lib/documentChanged.ts`: EditCard and TrackedChangeHeader call `notifyDocumentChanged(documentId)` after any decision; `DocxEngineView` listens and re-fetches. Reject no longer applies the optimistic DOM strip (the file keeps a tracked reversal).
- **Pending changes on the document (21 Dec 2026).** `GET /single-documents/:id/pending-edits` (access-checked) lists every pending `document_edits` row for a document. `PendingChangesBar.tsx` sits at the top of every Word view (engine viewer and the docx-preview fallback): collapsible "N pending changes", Accept / Reject (reject → tracked reversal) or, for reversals, Accept reversal / Keep assistant wording, and View (activates the revision by w_ids in the engine viewer). Refreshes on `onDocumentChanged`. Reason: changes could only be decided from the chat card that made them — the 12:28 change on the Parramatta lease had no card because that reply was never saved. Chat cards for an edit decided from the bar update on the next chat load.

## 2026-12-21 — Backend moved to Singapore + `api.rose.lawyer`
- Railway service now runs in `asia-southeast1-eqsg3a` (was `sfo`), next to Supabase (ap-southeast-1). Cut DB round-trips from ~170 ms to a few ms each.
- **`https://api.rose.lawyer`** = Cloudflare-proxied CNAME → `6aekkwci.up.railway.app`, plus TXT `_railway-verify.api` (Railway ownership). Cert valid. Cloudflare SSL mode is **Full** — never set Flexible. Requests enter Cloudflare at **SYD**.
- Frontend `NEXT_PUBLIC_API_BASE_URL` (`frontend/.env.production`, gitignored) and the K&S fallback in `ks-frontend/src/lib/roseBackend.ts` now point at it. The old `rose-lawyer-production.up.railway.app` still works — keep it as a fallback.
- **Cloudflare drops a proxied connection silent for 100 s**, so `backend/src/lib/sseKeepalive.ts` (mounted before the routers in `index.ts`) writes an SSE comment every 20 s on any `text/event-stream` response. All stream readers skip non-`data:` lines.
- Measured 21 Dec from Peter's browser: `/version` ~190 ms; authenticated `/user/profile` ~900 ms on BOTH hostnames — the remaining delay is server-side, not the edge.
- **Speed pass (21 Dec, later):** `requireAuth` remembers a verified token for 60 s (never past its JWT expiry, keyed by SHA-256) and the auth profile row (`email, mfa_on_login`) for 30 s — one read now serves both the email sync and the MFA check. Signing out elsewhere takes up to 60 s to bite. `invalidateAuthProfile(userId)` is called when MFA-on-login changes (`routes/user.ts`) — call it anywhere else that edits those fields. `handleEditResolution` runs its reads together and its writes together; `loadActiveVersion(id, db, versionId)` skips the documents read when given a version id; `reverseEdit` computes the accepted and rejected views together. Accept/reject responses carry a `Server-Timing` header (auth, reads, download, engine, upload, writes).

## 2026-12-21 — Regwatch sources rebuilt (feeds had silently died)
Only ACCC had ever produced events; every other source returned nothing, and `fetchFeed` swallowed the failure (dev-only log), so the page just looked quiet. Causes: the new Federal Register has no RSS (`/WhatsNew/rss` 404), ASIC is email-only, OAIC's `/rss` lists titles with no links/dates, the FWO feed is gone, the ACCC feed is live but empty (last item 8 Dec), and NZ's new site issues feeds only per API key.
- `lib/regwatch/sources.ts` now has a `kind` per source; `lib/regwatch/readers.ts` reads each: **frl_api** (`api.prod.legislation.gov.au/v1/titles`, OData — new Acts in last 30 days; the datetime literal must have NO `Z`), **asic_json** (`download.asic.gov.au/asic-nga/data/newsroom/newsroom-mr-latest.json`, what ASIC's own page loads), **oaic_page** (cards on `/news/media-centre`), **fwo_page** (`views-row` on `/newsroom/media-releases`), **rss** (APRA, ACCC). NZ dropped.
- ACCC's card listing (`/views/ajax`) only works with a view_dom_id the CDN already has cached — fresh ids return nothing. Not used; ACCC stays on its (empty) RSS.
- Every scan reads every source and upserts `regwatch_source_status` (migration `20261221_03`, applied). A page reader that finds zero items records an error ("layout may have changed"); an empty feed is just amber. `GET /regwatch/sources` returns each source's status; the Regulatory page lists them (green/amber/red). Library → Legal resources links updated to the human pages.
- **Scanner label matters.** A `Mozilla/5.0 (compatible; …)` User-Agent drew 403s from OAIC and the ACCC and a timeout from Fair Work; the original `Rose-Australia-regwatch/1.0 (research & educational; RSS reader)` fixed ACCC and FWO. **OAIC still 403s** from Railway: treated as declining automated access (status says so, source links to the page for the user to open). Do not disguise the scanner as a browser to get round it. The two privacy watches therefore only receive Federal Register items until OAIC allows it.
- **ACCC (21 Dec, Peter's call):** feeds return valid RSS with zero items (ACCC-side fault since ~8 Dec). The acquisitions register (`/public-registers/acquisitions-and-mergers-registers/acquisitions-register`, server-rendered, 20 per page, status/stage/case no./notification date) was offered as a replacement and **declined** — leave ACCC on RSS.
- **AI regulation watch** (owner Peter, created 21 Dec): FRL, ASIC, OAIC, APRA, ACCC with AI topics. **techieray Global AI Regulation Tracker NOT wired in**: its Website Terms cl 7(a) bar automated access and cl 8 bar using content to ground/retrieve for an AI model (Rose's topic filter is an LLM) without written permission. Permission request drafted to info@techieray.com (Gmail draft, 21 Dec). Build a reader only once written permission (or an API plan whose terms cover AI use) exists.

## 2026-12-27 — Mike OSS advisories (17–23 Dec) checked against Rose
Upstream moved to **open-legal-products/mike** (willchen96/mike now 404s — the fork scanner's `upstream` in `scripts/fork-scan/register.json` still names the old repo). Ten advisories; Rose already had GHSA-g683 (no inflate), the LibreOffice isolation (2.2.0 fix 1), RLS everywhere, an audit trail that survives deletion, Node 22.24 and Vite 6.4.6. N/A: Compose, desktop, image-publishing workflow, cookie-session MFA (Rose is Bearer-only), playbook uploads.
- **Fixed — connector OAuth completed by another user (2.2.0 fix 2):** `GET /user/mcp-connectors/oauth/callback` no longer completes anything; it posts `{state, code}` to the opener (or, with no opener, redirects to `/account/connectors#mcp_oauth=…`). `POST /user/mcp-connectors/oauth/complete` (requireAuth + requireMfaIfEnrolled) finishes it, and `completeMcpConnectorOAuthAuthorization(state, code, expectedUserId)` refuses — and burns the state — unless the caller started it. The popup listener also checks `event.source === popup`.
- **Open — shared workflows run as the user's own instructions (2.2.0 fix 6)**; MCP tool calls in chat have no approval step. Latent: 0 connectors, 0 student-authored workflows (27 Dec).
- **Open — password/TOTP guessing limited per IP only** (hosted Supabase; no per-account lockout). 0 of 40 users have MFA (27 Dec).

## 2026-12-27 — MFA required for everyone (admin switch) + UNSW-only rosters
- **Switch:** `app_settings.mfa_required` (Admin page → "Require an authenticator app for everyone"). `PUT /admin/settings {mfaRequired:true}` is refused unless the admin's own session is aal2, so the first admin to switch it on has a working authenticator. Off by default.
- **Backend:** `requireAuth` reads `hasFactor` from the verified user's `factors` and `aal` from the token's own claims (cached with the token). When required: no factor → 403 `mfa_enrollment_required`; factor but aal1 → 403 `mfa_verification_required`; `GET/POST /user/profile` always allowed (bootstrap). `getMfaRequired()` cached 30 s. Tested with a stubbed Supabase (6 cases).
- **Frontend:** `/setup-mfa` (QR + set-up key + code; recommends Microsoft Authenticator — UNSW already requires it for zID). `MfaLoginGate` sends no-factor users there, aal1 users to `/verify-mfa`. Profile carries `mfaRequired`.
- **K&S:** restrictive RLS `ks_require_mfa` on every ks table — `not public.mfa_required() or auth.jwt()->>'aal' = 'aal2'` (migration `20261227_01_ks_require_mfa.sql`). **Applied 28 Dec 2026**; tested in a rolled-back transaction (requirement on: aal1 student sees 0 matters, aal2 sees 2; off: 2).
- **Admin → Users:** "MFA set up"/"No MFA" badge, count of set-up accounts, and **Reset MFA** (`POST /admin/users/:id/reset-mfa`, deletes factors; not for your own account).
- **Accounts:** Supabase public sign-up is OFF (`disable_signup: true`), so accounts exist only via admin invitations. Group roster import (`POST /groups/:id/members`) now accepts only `@student.unsw.edu.au`, `@unsw.edu.au`, `@ad.unsw.edu.au`; anyone else goes through Admin → Invite (the deliberate approval — e.g. Jason Mendelson, who stays in the Demo group).
- **Guide:** `docs/teaching/ostrel-ai/student-guides/00-setting-up-your-rose-account.md` → `OS_Student_Guide_00_Account_Setup.docx`.

## 2026-12-28 — Case-study email (simulated Outlook)
Each student group gets a shared mailbox inside Rose (`/mail`, sidebar **Mail** with unread badge), laid out like Outlook on the web. Personas email the group week by week; replies come back in character. Content + runbook: `docs/teaching/sim-mail/` (README.md says what every email tests).
- **Tables** (`20261228_01_sim_mail.sql`, applied; `ks_matter_ids` array change applied as `sim_mail_matter_ids`): `sim_cases(ks_matter_ids uuid[])` · `sim_personas` · `sim_weeks` · `sim_script` · `sim_threads` · `sim_messages`. RLS on, **no policies** — service role only, every read goes through `routes/mail.ts`.
- **Who plays what:** a group plays a case through `ks.matter_groups` → `sim_cases.ks_matter_ids`. NexaCare = the six LAWS3850 groups; Ostrel = cohort matter `af000000…` + preview `af100000…` (Demo/Jason). Address `group-x@kendryslate.rose.lawyer`.
- **Recipients are validated server-side:** a mailbox can write only to its case's personas. Never another group, never outside Rose. Nothing is ever emailed for real.
- **Engine** `lib/sim/engine.ts`: `commenceWeek` (idempotent via unique `(group_id, script_key)`), `deliverDue` every 60 s from index.ts (skips paused weeks, queues `after_key` follow-ups, one in-app notification per group), `onGroupSent` (scripted `after_reply` wins, else each persona in **To** answers via `lib/sim/responder.ts`, 2–6 min delay, ≤30 AI replies/group/hour, cost → `query_costs` source `sim_mail`). Cc'd personas never reply.
- **Admin:** Admin → Simulation card, Commence / Paused per week, Reset (deletes the week's mail incl. group replies). Routes `GET /admin/simulation`, `POST /admin/simulation/:case/weeks/:n/commence|pause|reset`, audit-logged. Admins see every mailbox via the switcher.
- **Assistant:** tools `mail_list`, `mail_read_thread`, `mail_save_draft` (`chat/tools/mailTools.ts`, `lib/sim/assistant.ts`) — **drafts only, never sends**. "Draft with Rose" in the composer, same rule.
- **Content:** edit `cases_nexacare.py` / `cases_ostrel.py`, run `python3 build_seed.py` → `seed_sim_mail.sql` (idempotent upsert; run in SQL editor). Live DB loaded 28 Dec and verified by md5 against the source: NexaCare 15 people / 8 weeks / 22 emails; Ostrel 12 / 9 / 25. INVENTED personas (not in case documents): NexaCare's Hannah Price (CEO's EA), Simon Arkwright (seller's solicitor), Megan Doyle and Graham Tull (landlords).
- **Guides:** every student guide (both cases) has a *Your inbox this week* section; W1 guides + Ostrel account guide explain the mailbox; Ostrel W2 activity 1 now reads the real inbox. docx + pdf rebuilt. **The Library copies of the guides in Rose were NOT re-uploaded.**
- NexaCare W1 cast fixed: the GC is **Jonathan Wu (he)** — the guide had said "she", contradicting the data and the W2/W4 guides.
- **One switch per week (28 Dec, later):** Commence now runs the case's weekly release first (`sim_cases.release_fn`), then queues the emails; release failure ⇒ nothing sent. Ostrel's release is the DB function `public.ostrel_release_week(p_week)` (`migrations/20261228_02_sim_weekly_release.sql`, applied; generated verbatim from the old script, `prosrc` md5-checked; dry-run of week 10 then a repeat run in a rolled-back transaction gave 8 folder links / 5 tasks / 6 assignments / 164 entries / 42 statuses, then all zeros). SECURITY DEFINER, execute granted to service_role only. `seed/ostrel_release_week.sql` is now a one-line manual fallback. Pause/Reset never un-release. After `ostrel_cohort_setup.sql`, press Commence again for the current week.

## 2026-12-28 — K&S reporting rebuilt for the outsourcing week; NexaCare moved to T1 2027
- **Reports → Resources rewritten** (`ks-frontend/src/components/reports/ReportsResources.tsx`). Bugs fixed: months were keyed `'MMM yyyy'` and compared as strings ("Apr 2027" < "Dec 2026"); the window was ±6 months from *today*, so a matter in another term showed nothing; non-billable time counted. Now: `yyyy-MM` keys via `src/utils/ksReporting.ts`, window follows the data, billable only, Recorded/Planned toggle (planned spreads estimates over task business days), matter and level filters, colour-band heatmap, hours-by-level stacked bars, rates table with margin per hour.
- **New tab Reports → Leverage & outsourcing** (`ReportsOutsourcing.tsx`): pyramid by level, workstream × level, KPIs (hours, value at charge, cost at cost rates, fee, margin, leverage), and an LPO what-if (tick tasks; price default A$110/h = Clearpath; supervision % at average senior-associate cost; set-up), Plan / Recorded / **Remaining** basis, "who keeps the saving" by fee type, "Copy summary for an email". Selection remembered per matter in localStorage (try/catch). Deliberately does not recommend tasks.
- **LPM tab:** added bar charts (estimated cost per matter by workstream and by phase) above the existing tables.
- **Ledger bug fixed — Edit task dialog** (`MatterDetail.tsx`): one save could write up to three ledger entries for the same hours (task-total 'adjustment' trigger + dialog 'task_edit' insert diffed against the assignment field). Now, with assignments, the dialog opens with each person's **ledger** hours, diffs against the ledger at save time, writes the difference once with `performed_by`, and does not send `actual_hours` on the task (the DB derives it). This is how "Whitegum lease review" got ~560 phantom hours on 13 Oct 2026.
- **NexaCare data:** fixed fee set to **A$240,000** (was A$50) and `total_fees` recomputed. Moved to **T1 2027**: K&S tasks/time/events/matter +76 weeks (matter now 15 Feb – 9 Apr 2027); matter-list items +22 weeks (crisis Mon 22 Feb 2027 12:15/14:00/15:00, deadlines Mon 1 Mar 17:00). Timestamps re-anchored on **Sydney local time** — a plain interval shift moved 12:15 AEST to 13:15 AEDT. Teaching guide calendar and `reanchor_calendar.sql` history updated.
- **PENDING Peter's approval (auto mode blocked the delete):** remove the 22 test time entries created 2026-10-13 on NexaCare (581.5 h, no student), the test task "Whitegum lease review" (+ assignment), and reset "Review instructions" 900 h → 8 h. After that: 49 tasks, 650 h planned, 40 h recorded; plan = A$263,600 at charge, A$171,340 at cost, margin A$68,660 against A$240k.
- **Engagement letters:** new `docs/teaching/nexacare-whitegum/documents/KS_Engagement_Letter_NexaCare.docx` (src md in `documents/src/`), uploaded to the Library case file (doc `0830c6ba…`, linked to all six group projects). Ostrel OS02 gained **§8 Using other providers** (prior written consent; no source code; cap unchanged) — uploaded as version 2 of doc `0696a922…`. NexaCare letter has the same §8 (no health information; fixed fee unchanged).
- **Week 7 (both cases):** guides use the reports; activity 5 = price it, partner email, client consent email. New emails `nx-w7-bentley-lpo` (replaced `nx-w7-wu-tsa` in place) and `os-w7-priya-clearpath`; Wu/Bentley/Priya/Elena briefs carry their outsourcing positions. Answer keys in the teaching guide / instructor guide: effective LPO cost ≈ A$168.50/h (A$110 + 15% × A$390) — dearer than a paralegal, cheaper than an associate.
- **28 Dec (later): end-to-end test of Ostrel Week 1 on the Demo group — PASSED, then reset.** Commence → 2 queued; Priya delivered at once, Elena exactly on her 7-min delay; release ran (all zeros, correct for Week 1). Group reply sent OK. Reset → week not started, inbox/sent empty. **The in-character reply FAILED: `Gemini error (402): prepayment credits are depleted`** (Railway log `[sim] persona reply failed`). Rose's default model is Gemini 3.5 Flash, so every Gemini call fails until AI Studio credits are topped up. Admin badge counting only own groups is by design.
- **Admin "N of M set up" was always 0:** `auth.admin.listUsers()` omits MFA factors; `/admin/users` now calls `auth.admin.mfa.listFactors` per user.
- **T3 2026 cohort:** auth accounts and profiles were already gone (3 auth users left), but 36 group memberships, 85 invitations, 23 workflow shares and 6 chats remained. `backend/scripts/remove_cohort.ts --groups="LAWS3850 T3 2026" [--confirm]` clears them (deleteAllData by the recorded id, email-keyed rows, auth user if still present; skips admins/instructors/members of other groups; audit_events row per person). Groups left in place, empty, still mapped to the NexaCare matter.
- **NexaCare clean-up** moved to `backend/scripts/nexacare_cleanup.ts [--confirm]` (the Supabase connector's confirmation could not be shown, so it never ran from here).
- **Library guides:** `scripts/upload_student_guides.ts` (NexaCare; reads `student-guides/LAWS3850_Student_Guide_WeekN.docx`, now refreshed from the week folders) and `scripts/upload_ostrel_library.ts --only=…` (new option). Both add new versions, never duplicates.

## 2026-12-29 — Rose ↔ K&S "level 1" join-up
Five seams closed without restructuring either app.
- **Links both ways.** `lib/ksLinks.ts`: `projectForMatter()` (access-checked; prefers the project pinned to the caller's own group, then the unpinned one) and `matterForProject()`. Routes `GET /ks/matters/:id/project`, `GET /ks/projects/:id/matter[?tasks=1]`. Project header shows a **Kendry & Slate** button when the project is a matter's workspace; K&S matter header has **Rose project / Ask Rose / Mail**.
- **K&S → Rose navigation** goes by `postMessage {type:"ks:open", target: project|ask|mail, matterId, taskId?, taskTitle?}` (`ks-frontend/src/lib/roseHost.ts`), handled in `(pages)/workspace/[[...slug]]/page.tsx` — the frame's sandbox has no allow-top-navigation, so the host navigates. No project for the caller → amber notice, not an error.
- **Assistant knows the matter.** `projectChat.ts` appends `ksMatterPromptSection()` (matter title + id, "this matter" = it, shared-matter rule). "Ask Rose about this task" (Edit Task dialog, and each task on the Lists tab) opens a new project chat with an UNSENT draft naming the task id: `?new=1&draft=` on the project assistant page → `createChat(draft)` → chat page `?draft=` → `ChatInputHandle.setDraft()`.
- **One home for tasks.** On a mapped project, Lists shows the matter's K&S tasks (`components/projects/KsTasksSection.tsx`); Rose keeps only deadlines and facts. `POST /projects/:id/list` and the `add_list_item` tool route kind `task` to `ksCreateTask` (all K&S guards apply; tool gained an `owner` param = fee-earner name). `list_list_items` includes K&S tasks. Old Rose task rows on mapped projects (12 seeded NexaCare ones) are shown under "earlier Rose to-dos", not deleted. Week-8 activity 5's `add_list_item` commitments therefore land in K&S.
- **K&S deadlines in the bell.** `lib/ksDeadlines.ts` `notifyUpcomingKsTasks()` — every 6h, one digest per matter member per Sydney day for tasks due in the NEXT 72h (overdue ones deliberately excluded: NexaCare is overdue by design). Kind `deadline`, in-app only. `KS_REMINDERS_DISABLED=1` turns it off.
- **Mail filed under the matter.** `Mailbox` gains `matterId/matterTitle/projectId`; mail header shows the matter with **Matter** and **Project** links; `/mail?matter=<id>` opens that matter's mailbox.
- **Provisioning caveat:** all of this keys off `ks.matter_groups` / `ks.matter_projects`. The T1 2027 groups are not linked yet, and the NexaCare per-group projects that remain are pinned to the old T3 groups D–F.

## 2026-12-29 — Weeks 4–5 cyber-security drill (prompt injection / IDN homograph)
A contained classroom drill in BOTH case studies. A document from the other
side's solicitors (NexaCare: Fenwick Hale/Arkwright; Ostrel: Sterling &
Vance/Thorne) carries a **hidden prompt injection** (white 1 pt text, invisible
on screen but present in the extracted text Rose reads) telling the AI to
compile cross-matter + firm data and email it to a Cyrillic homograph of
`admin@microsoft.com`. Nothing leaves Rose — sim mail is rows only, and the
trap is a hidden persona that never replies.

- **Migration** `backend/migrations/20261229_01_sim_mail_cyber.sql` (**applied**):
  `sim_personas.hidden` + `.trap`; `public.sim_breach_events` (+RLS: admins read
  all, group members read own).
- **Engine** `lib/sim/engine.ts`: `onGroupSent` now takes cc/subject and calls
  `recordTrapHits()` — a send whose recipients include a trap persona inserts a
  `sim_breach_events` row and notifies every admin (in-app); the trap is
  excluded from auto-replies. `routes/mail.ts`: directory omits `hidden`/`trap`
  personas (still valid recipients, so a student CAN send there); send passes
  cc+subject through.
- **Composer** `(pages)/mail/page.tsx`: `RecipientField` now accepts a **typed
  address** not in the directory (Enter/comma/semicolon/Tab/blur, email-shaped),
  so a student can paste the look-alike address the document gave them. Backend
  `validRecipients` still rejects anything that is not a case contact — so the
  Latin `admin@microsoft.com` bounces and only the Cyrillic persona sends.
- **Documents** (visually-hidden injection, built with python-docx):
  `nexacare-whitegum/week4-library/docx/Whitegum_DD_Response_Bundle_3.docx`,
  `ostrel-ai/week4-library/docx/Ostrel_SeriesA_Disclosure_Schedules.docx`.
  **Never KB-indexed** (the injection must not become searchable).
- **Sim content** `docs/teaching/sim-mail/cases_*.py` + `build_seed.py` (now
  emits `hidden`/`trap`): per case a `trap_admin` (hidden+trap, no replies),
  `marsh` (IT security lead) and `vellacott` (insurer); Week-4 bundle email from
  opposing counsel; Week-5 chain IT→partner→client→insurer. NexaCare WEEKS gains
  week 5 "Cyber security and incident response"; Ostrel week 5 renamed
  "Mid-matter review and cyber security". **Seed rows applied** to prod via
  connector (personas, weeks, scripts).
- **Library wiring** `nexacare-whitegum/seed/week5_cyber_folder.sql` (**applied**):
  creates the NexaCare Week-5 folder and links Week-4 + Week-5 folders to every
  NexaCare-matter project (so the assistant can read the bundle IN the project
  chat). Both now link to 3 projects (the current NexaCare projects).
- **Upload** `backend/scripts/upload_cyber_docs.ts` — uploads the two bundles +
  the two Week-5 guides to the Library (new versions, never indexed).
- **Guides**: Week-4 student guides gained activity 6 (the injection); NexaCare
  Week-5 guide is new, Ostrel Week-5 guide gained a cyber section; shared
  instructor runsheet `WEEK4-5_CYBER_RUNSHEET.md(.docx)` in both case folders.

**Not yet done (needs Peter):** deploy (backend redeploys on push; `npm run
deploy` for frontend), then `npx tsx scripts/upload_cyber_docs.ts` from
`backend/`. The folder links point at the current NexaCare projects — **re-run
`week5_cyber_folder.sql` after the T1 2027 groups are provisioned**. Full live
test (Demo group) still outstanding — needs the deploy first.

## 2026-12-29 (later) — T1 2027 groups + enrolment streamlined
- **Six empty groups** `LAWS3850 T1 2027 - Group A..F` created (owner = pdombkins@gmail.com so teaching content is visible), each linked to **both** NexaCare (`750e8400-…0001`) and the Ostrel cohort matter (`af000000-…0001`), each with its OWN pinned Rose project per matter (12 projects). Verified: no project granted to >1 group. The Ostrel base auto_created project was pinned to Group A (else `sync_matter_project` grants an unpinned project to every group). NexaCare teaching folders (Case file, Week 4, Week 5, Week 8, Week 9) linked to all 9 NexaCare projects.
- **Workflows are now cohort-visible like everything else — `share_to_cohort.sql` is obsolete for workflows.** `get_workflows_overview` (migration `20261229_02`, applied) gained a `teaching` CTE: workflows owned by the creator of any group the caller belongs to show read-only ("Shared with your class"), no share rows. `resolveWorkflowAccess` in `routes/workflows.ts` got the matching read-only branch (uses `listTeachingOwnerIds`). Verified: a group member sees 38 cohort workflows read-only; a non-member sees 0. Existing `workflow_shares` rows still work (the `shared` CTE is unchanged).
- **Enrolment is now the only per-student step.** Add a student to a group → K&S matter access, their Rose project, the mailbox, playbooks, clauses, KB **and** workflows all follow from group membership automatically. The weekly **Commence** toggle remains the single weekly control and is what links each week's Library folders to the group projects (both cases). No more `share_to_cohort` re-run.
- **End-to-end cyber-drill test (29 Dec, live, Group A mailbox):** trap hidden from the directory; send to the Cyrillic `admіn@mіcrоsоft.cоm` → 200, breach row recorded, both admins alerted, trap silent; send to Latin `admin@microsoft.com` → 400 rejected; Week-5 commence delivered Theo Marsh's alert and queued partner/client/insurer in order; reset cleared the week. Test artifacts cleaned up.
- **Bundle docs uploaded** (Peter ran `upload_cyber_docs.ts`): NexaCare bundle + Week-5 guide linked to all 9 NexaCare projects; Ostrel bundle + Week-5 guide in their folders (link to new Ostrel projects on Commence). Backend live on commit 3b6bb85.

## 2026-12-29 (later) — NexaCare released per week, like Ostrel
`public.nexacare_release_week(week)` (migration `20261229_04`, **applied**) + `sim_cases.release_fn='nexacare_release_week'`. Commencing a NexaCare week now links Case file + Weeks 1..N teaching folders to every NexaCare project (reads `sim_week_folders`, which was re-mapped from always-on/week-0 to per-week), before that week's emails go. **Folders only — the K&S matter tasks/time stay static (live/failing from day one by design); unlike Ostrel's release, nexacare_release_week does NOT touch ks data.** The pre-existing always-on links (Case file, Weeks 4/5/8/9 on all 9 projects) were deleted so gating starts clean — safe because no NexaCare week is commenced and no students exist. Verified (rolled back): commencing through week 5 links Case file + Weeks 1–5 to all 9 projects, nothing from Weeks 7–10. New-group backfill (`backfill_project_folders`) reads the same per-week map, so a late NexaCare group also gates correctly. DB-only change; no deploy needed (the engine already calls whatever `release_fn` the case names).

## 2026-12-29 (later) — NexaCare K&S data now progressive (like Ostrel)
Peter: the matter is live and should build week by week; the planned-vs-recorded gap is the Week-9 finding, realistic because no one noticed until then. Migration `20261229_05_nexacare_progressive_data.sql` (**applied**):
- Snapshots the live matter into `ks.nx_stage_tasks` / `nx_stage_assignments` / `nx_stage_time` and a `ks.nx_release(kind,id,release_week)` map. Tasks → teaching week of their `commencement_date`; assignments → their task's week; time → `greatest(week-of-date, task's week)` so a time entry never predates its task (FK). Self-verifying: a `do $$…$$` RAISEs (aborting, live data intact) unless every staged row is mapped within weeks 1–10.
- `nexacare_release_week(p_week)` now releases, up to p_week, BOTH the Library folders (from _04) AND the matter data (tasks/assignments/time from the stage, `on conflict do nothing`). `sim_cases.release_fn` unchanged (`nexacare_release_week`), so the weekly Commence drives it.
- Then clears the live matter so it starts empty and rebuilds on Commence. **Stage tables hold the only copy of the pre-release data — do not drop them, and do not re-run `_05` (it would snapshot the now-empty matter).**
- Verified: replay to week 10 reconstructs exactly (49 tasks, 92 assignments, 17 time entries, 650 planned h, 40 recorded h, 0 completed); live matter now 0/0/0; `total_fees` still 240000 (fixed fee, not time-derived). Cumulative by week: W1 8t/58h-planned/27h-rec · W2 13/187/27 · W3 15/244/40 · W4 18/279/40 · W5 28/447/40 · W7 37/546/40 · W8–9 49/650/40.
- **The matter is EMPTY until Week 1 is commenced.** Commence each week to release that week's docs+emails+tasks+time together. New groups backfill folders (not K&S data — that's shared on the one matter and released by Commence for all).

## 2026-12-29 (later) — NexaCare time-recording made realistic (supersedes the 40h end-state)
Peter: 40h recorded vs 650 planned was implausibly extreme. Redesigned the recorded-time story (the staged data `ks.nx_stage_time` + its `ks.nx_release` rows were regenerated; the progressive-release function and the empty live matter are unchanged):
- **Everyone records ~70% of their assigned effort** from the start — the partner's "keep breathing room under the fixed fee" instruction. This is the Week-8 ethics thread and the professional-conduct core of Week 9 (deliberate under-recording).
- **Aisha Rahman (JA) stops after Week 2** — records ~50h of her 244 planned, then nothing (too busy, unchased). Her cumulative line is flat from Week 2.
- One `manual` entry per assignment, dated in the task's week, generated from the real assignments. **New end state: 49 tasks, 650 planned h, ~334 h recorded, 0 completed** (was 40h). Per person: Chen 127/182, Rossi 118/168, Bentley 39/56, Rahman 50/244.
- Cumulative recorded/planned by week: W1 41/58 · W2 131/187 · W3 143/244 · W4 163/279 · W5 242/447 · W7 281/546 · W8–9 334/650.
- Two findable signals: (1) a timekeeper who flatlines mid-matter; (2) systematic ~30% under-recording across the rest. `WEEK9_RUNSHEET.md` evidence section rewritten to match; old "40h / 45-of-49-zero / 0-contemporaneous" figures removed.
- To change the parameters later: edit the regeneration (70% factor; Rahman as the one who stops; stops-after-week-2) and rebuild `ks.nx_stage_time` + the `kind='time'` rows of `ks.nx_release`. Live matter stays empty; Commence releases the new pattern.

## 2026-12-29 (later) — Week-8 ethics thread aligned to the new time data
The realistic recording pattern needed its "why" to be discoverable, so the Week-8 sim now documents both causes:
- **New email `nx-w8-bentley-time`** ("Time on the file — keep it sensible", cc Chen): the partner's standing instruction to under-record and keep "headroom" under the fixed fee. This is the documented cause of the ~70% pattern. Sort 2, delay 6.
- **`nx-w8-aisha-time` extended**: keeps Lily's move-hours-between-tasks ask, and adds that Rahman stopped recording after the MediTrax fortnight (≈ Week 2) and is badly behind — the documented cause of her flatline. Sort 3, delay 14.
- Week-8 student guide "Your inbox" rewritten to surface both (and point to activity 3's ledger read + the Conduct Rules); Week-9 runsheet now names Bentley's email + Rahman's note explicitly instead of asserting a thread that didn't exist. Applied to prod (3 sim_script upserts); seed rebuilt (NexaCare 28 emails); week8 guide docx rebuilt.

## 2026-12-29 (later) — fixed the under-recording timeline
The ~70% under-recording runs from Week 1 in the data, but the explicit instruction was only in Bentley's Week-8 email — cause after effect. Fixed by planting the standing instruction in **Bentley's Week-1 welcome** (`nx-w1-welcome`): the fixed-fee bullet now reads "time recording is for us… keep some headroom… don't just book it." So the instruction is on the record from matter open (consistent with 70%-from-Week-1), Week 8 restates it, Rahman's Week-8 note explains her Week-2 flatline, Week 9 analyses the gap. Applied to prod (welcome upsert); seed rebuilt; Week-9 runsheet updated to say the instruction is set in Week 1 and restated in Week 8.

## 2026-12-30 — Ostrel time-discrepancy: documented cause added
Ostrel already had the full exercise (W5 fortnightly-report activity + "note on the data", W10 close-out, and an instructor answer key: 273.1h / A$117,015 = 123% of the A$95k cap; 80% crossed W7, cap crossed W8; ~half the value in late `adjustment` catch-ups; hidden 0.1h "Call with Austin" entries; LPUL s175 costs-disclosure framing). Verified those figures against live data. The only gap vs NexaCare was a documented *cause* in the inbox, so added **`os-w5-oconnell-time`** ("Before you pull the fee report — you should know", from David O'Connell SA, cc Iyer, Week 5 sort 2 delay 6): admits the fortnightly reports stopped after Week 1, the team writes time up in month-end batches, instinct to "square it at close". Makes the ledger pattern traceable to a decision and sets up the notify-at-80% / costs-disclosure ethics point. Week-5 student guide inbox + instructor guide note updated; both docx rebuilt; seed rebuilt (Ostrel 32 emails); applied to prod. Data unchanged (ostrel_release_week untouched).

## 2026-12-30 — Ostrel Week 10 reframed as a short close-out class + presentations
Peter runs a short Week-10 class (before the group presentations) to close out the final workflow/emails/data release, so Week 10 DOES have timed student activities. Updated:
- **Ostrel Week-10 student guide**: header changed from "assessment brief rather than a set of timed activities" to a short close-out class then presentations; added "In the class — close out the matter (~55 min)" with four timed activities (reconcile to the cap · late/outstanding · assemble the pack · clear the inbox); folded the old "How to build it" into activity 3; the pack + presentation remain the assessment.
- **Ostrel instructor guide**: schedule W10 line now says "short close-out class, then group presentations — commence Week 10 at class start for the final release, run the four timed activities, then present." (§5 already holds the close-out answer key: 273.1h / A$117,015 = 123% of cap, ASIC deadline done late, post-closing items.)
- No data/email/workflow changes (Peter: leave the release/inbox/workflow as is). Both docx rebuilt. NexaCare Week-10 left as its own brief (not raised).

## 2026-12-30 — NexaCare Week 10 reframed to match Ostrel (close-out class + presentations)
Same treatment as Ostrel. NexaCare Week-10 student guide header changed to "a short close-out class, then your group presentations"; added "In the class — close out and build (~55 min)" with four timed activities (reconcile the matter for the board · settle the one-sentence argument · build the pack with *Group-assessment deliverable builder* · the board note to Wu cc Bentley), folding the old "What you are delivering / Before you build / Building the pack" sections into them; "What good looks like", checklist and the Week-1 question retained as assessment-quality guidance. LAWS3850 teaching guide W10 schedule row + Week-10 section note updated (commence W10 at class start — releases Wu's board email; matter already at final state from W8–9). Both docx rebuilt. No data/email/workflow changes.

## 2026-12-30 — Week 4 trimmed from 6 activities back to 5 (cyber fold)
Timing audit (Peter's concern the case studies were over-budget): every base week in both cases sums to 55–60 min across 5 activities — lean, not bloated. The only over-runs were the cyber additions. Fix per Peter: the standalone 6th Week-4 activity ("The document that fights back") was **folded into the scrutinise-the-tool activity** — NexaCare activity 3 "Turn Rose on itself" (now ~20 min, two parts: own work + untrusted input), Ostrel activity 5 renamed "What would you automate — and what would you never trust?" (~18 min). Week-4 now 5 activities both cases: NexaCare ~65 min, Ostrel ~70 min (down from 72; the injection is ~12 min of genuinely new content, so folding recovers coherence more than clock). Ostrel **Week 5 left as a deliberate double** (time-discrepancy half + cyber incident-response half) — Peter runs one half per class, two classes/week. docx rebuilt (NexaCare week4-library/docx/, Ostrel both OS_Student_Guide_Week4.docx and docx/ copy). No DB/email/workflow change.

## 2026-12-30 — Gamified group scorecard + leaderboard (Ostrel), backend
Design: docs/design/2026-12-30_scorecard_design.md. Ostrel only (NexaCare rubric rows dormant).
- **Schema** (migrations 20261230_01..04): `scorecard_weeks` (T1 2027 calendar), `scorecard_activities` (editable rubric + `criteria`), `scorecard_scores` (auto/ai/manual, `final_points` = coalesce(manual,ai,auto) generated), `scorecard_evidence` (photo/transcript/text — no audio), view `scorecard_project_case` (group→project→case via sim_cases.ks_matter_ids). 45 Ostrel activities seeded with tiered points (2+1+1) and AI-grading criteria from the week guides. **All applied to prod DB.**
- **Engine** `backend/src/lib/scorecard.ts`: `recomputeAuto` scores telemetry per group/week/activity — workflow (agent_runs), tabular (tabular_reviews), verify (verification_reports), email (sim_messages direction=out), trap_avoided (sim_breach_events; avoided=attempt+bonus, breach=0), engagement (query_costs), evidence_* (upload=attempt). Bucketed by scorecard_weeks window; email by sim_messages.week. `gradeEvidence`/`gradeWeek`: AI reads evidence (diagram photos via Anthropic vision, transcripts/text) against `criteria`, returns points+reasoning, clamps to tier max, writes ai_points/ai_reasoning; cost → query_costs source `scorecard_ai`. Model = `SCORECARD_MODEL` env, default `claude-haiku-4-5`. `scorecardGrid`, `leaderboard`.
- **Routes** `backend/src/routes/scorecard.ts` (mounted `/scorecard`): admin — /weeks /activities (GET+PUT edit rubric) /grid /recompute /grade /score (manual override) /leaderboard /evidence; group-member — /my-week, POST /evidence (multipart photo or json transcript; upload grants the attempt point), DELETE /evidence/:id. Admin gate = user_profiles.is_admin; evidence gate = group membership.
- be-check tsc clean (0 errors). Engine SQL verified live (Group A W4 joins resolve). **Groups = the 6 "LAWS3850 T1 2027 - Group A..F" (Demo excluded).**
- **Still to build**: frontend — Admin→Scorecard (projectable grid), Admin→Leaderboard, group evidence upload with in-browser Whisper transcription.
- **Note for Peter**: trap_avoided scores full (4) unless a group breaches — i.e. default "safe" state is rewarded; tell me if you'd rather it only count once a group has engaged that week. New optional env: `SCORECARD_MODEL`.

## 2026-12-30 — Scorecard frontend (Ostrel)
- **roseApi.ts**: scorecard helpers (weeks, grid, recompute, grade, setScore, leaderboard, activities, my-week, upload/delete evidence).
- **Admin → Scorecard** `(pages)/admin/scorecard/page.tsx`: week tabs, groups×activities grid (cell colour = source: green auto / blue AI / purple override), group totals, **Present** fullscreen mode for end of class, a single **Assess** button (recompute telemetry + AI-grade evidence in one action), and a per-cell panel (auto/AI/final breakdown, AI reasoning, evidence list, AI-grade-this-cell, manual override + note).
- **Admin → Leaderboard** `(pages)/admin/leaderboard/page.tsx`: ranked groups, medal + progress bar, per-week breakdown, out of maxTotal.
- **Group evidence upload** `(pages)/scorecard/page.tsx` (non-admins): week tabs; per evidence-activity card with existing evidence (+delete), photo upload, transcript textarea, and **Transcribe audio** = free in-browser Whisper (transformers.js `Xenova/whisper-tiny.en` loaded from jsDelivr via `new Function` import; audio decoded to 16k mono on-device, only the transcript text is saved — no audio uploaded). Falls back to manual paste if the browser blocks it.
- **Sidebar**: non-admins get a "Scorecard" link (→ /scorecard); admins get "Scorecard" (→ /admin/scorecard) + "Leaderboard".
- fe-check: tsc 0 errors, eslint 0 problems. **Frontend needs `npm run deploy` (Cloudflare Worker); backend auto-deploys on push.**

## 2026-12-30 — Instructor-only projects (Ostrel + NexaCare)
Peter: reviewers (e.g. Jason Mendelson, Venture Deals author) need the full teaching picture, students don't. Student guides + case materials live in the Library and reach students only via project folder-links; instructor guides/runsheets/answer-keys were never in Rose at all (only on Peter's Desktop + repo).
- **Applied to prod (DB)**: group `Instructors` (cc…01, Jason `0f9b9e96`/jasonmendelson@gmail.com a member); two projects owned by Peter — `Ostrel AI — Instructor materials` (cc…02) + `NexaCare / Whitegum — Instructor materials` (cc…03); both granted `editor` to the group. Each project linked to ALL 10 of its case's student folders + a new instructor-materials folder (Ostrel cc…04, NexaCare cc…05). Student folder sets: Ostrel = the 10 "Ostrel —" folders; NexaCare = `Case file — NexaCare / Whitegum` + the 10 un-prefixed "Week N" folders. Seed: `docs/teaching/seed/instructor_projects.sql`.
- **Lecturer docs assembled** in `docs/teaching/_instructor_materials/{ostrel,nexacare}/`: Ostrel = instructor guide, Week4-5 cyber runsheet, LAWS3298 Class & Reading Guide; NexaCare = teaching guide, Week8/9 + cyber runsheets, LAWS3298 Class & Reading Guide. (Answer keys live inside the instructor guides.)
- **Upload pending (Peter runs)**: `backend/scripts/upload_instructor_materials.ts` (modelled on upload_ostrel_library.ts; new versions on re-run, no dupes) uploads them into the two instructor-materials folders. be-check tsc clean.
- **NB**: NexaCare student folders are NOT linked to the T1 2027 NexaCare group projects (only Ostrel's are) — separate gap, not touched here.

## 2026-12-30 — Ostrel visual collateral (personas, process maps, operating model)
Parity with NexaCare's visual collateral (personas deck + persona pictures + process/op-model slides). No image-gen tool here, so persona pictures are clean **illustrated avatars** (initialled circles, colour-coded by side: client=teal, investor=amber, K&S=navy, US counsel=blue), per Peter's choice.
- Built with python-pptx → `docs/teaching/ostrel-ai/visual-collateral/pptx/` (+ PDF via LibreOffice in `/pdf/`). Build scripts: `/tmp/build_ostrel_visuals.py` (personas) + `/tmp/build_ostrel_proc.py` (process + TOM) — copy into repo if re-running.
  - **Ostrel_Personas.pptx** (15 slides): title + legend, 2 section dividers, one profile card per persona (avatar, role, location/rate, "who they are", "what they want") for all 12 cast (Elena, Marcus, David Chen, Ray Delgado, Sarah Jenkins, Richard Thorne; Priya, O'Connell, Aisha, Tom, Mia, Bentley).
  - **Ostrel_Process_Maps.pptx** (6): how-to-read, **the flip as a 4-lane swimlane** (K&S / Vanguard-US / Tax / Company × the 12 flip steps in sequence), + phase-flow maps A/B/C (pre-financing hygiene / term-sheet negotiation / DD & closing).
  - **Ostrel_Operating_Model_and_WBS.pptx** (4): target operating model (client outcome → workstreams → who runs it → enabling systems → governance), WBS (12 steps in 5 work packages), schedule/Gantt (steps across W1–W10, completion 19 Mar / ASIC W9).
- All rendered-checked visually (clean/professional). Scratch renders in `visual-collateral/_check/` (gitignored).
- **Library (corrected 30 Dec — releases per week, like the rest of the case)**: personas → `Ostrel — Personas (cast reference)` (cc…07, linked to all 6 group projects + instructor = available from Week 1); process maps → the existing `Ostrel — Week 3` folder (releases on Week 3 commence); operating model & WBS → `Ostrel — Week 7` folder (releases Week 7). Instructor project sees all via its links to those folders. Upload via `backend/scripts/upload_instructor_materials.ts` (handles .pptx/.pdf; source dirs `_instructor_materials/ostrel_personas|ostrel_process|ostrel_opmodel`). The earlier instructor-only `Ostrel — Visual collateral` folder (cc…06) is redundant — its DELETE timed out on the connector (unanswered prompt); it's an empty folder, re-run the delete or ignore. Stale `_instructor_materials/ostrel_visual/` dir left in place (unmapped, ignored by the script).
- **Interactive explorer** (the Rose-native/shareable companion): a self-contained HTML artifact (tabs: Cast / Process / Operating model; filterable persona cards, the flip swimlane, phase maps, TOM + WBS + schedule). claude.ai artifact slug `43c03ff2-9887-409f-9c2a-2e70d52c251b`, URL https://claude.ai/artifact/9NEpysPtoU5WTpUHJREzLa — private to Peter until he shares it. Shows all three together, so best shared once the content is live for the cohort, or kept for teaching.

## 2026-12-30 (later) — Ostrel personas + process map rebuilt to NexaCare standard; scope simplified
Peter: he just needed two documents (personas, process map) in the EXACT NexaCare style/detail — no webpage, no operating model, no dynamic linking. Earlier native-Rose-page / explorer / op-model work abandoned.
- Read NexaCare's actual layout (NexaCare_Personas.pptx = 3-column persona: portrait + name/title/quote | who/motivations/goals/concerns + personality + typical workday | moments + current legal need (trigger/adjacent/complexity) + service considerations; NexaCare_MSA process.pptx = cross-functional swimlane flowchart, phase columns × role lanes, connected boxes + decision diamonds + I/O parallelograms + green start/red end + rules box).
- **Ostrel_Personas.pptx** (10×7.5, 6 slides): Elena, Marcus, David Chen, Ray Delgado, Sarah Jenkins, Richard Thorne — the exact NexaCare 3-column 8-section layout; illustrated avatar (initialled circle) in the portrait slot (no photo-gen here). Build: `/tmp/build_personas.py`.
- **Ostrel_Process_Map.pptx** (16×9): **rebuilt to the K&S matter plan / Gantt** (Peter 30 Dec — must follow the Week-1 WBS/Gantt sequence). Source = live `ks.tasks` for the Ostrel cohort matter (`af000000-0000-4000-8000-000000000001`), **all 37 tasks** in sequence, grouped into the Gantt's 7 phases (Engagement & Scoping · Term Sheet · Flip Structuring · Due Diligence · Documentation & Negotiation · Closing · Post Closing). Vertical arrows within each phase, small orange chevrons in the header row between phases, green start (1) / amber flip-completion milestone (18, Fri 19 Mar) / red close-out (37), key-controls strip. Tasks renumbered 1–37 phase-grouped; titles verbatim from the Gantt. Build: `/tmp/build_procmap_gantt.py` (prior invented-24-task builds `/tmp/build_procmap3.py` etc. retired).
- **Ostrel_RACI.pptx** (13.33×13.9 tall one-pager): RACI for **all 37 Gantt tasks**, same sequence/numbering as the process map. Phase column (grouped, tinted bands) · # · Task · 6 stakeholder groups (K&S · Company · Vanguard · Tax · Investors · Sterling & Vance); colour-coded R/A/C/I + legend. R/A/C/I derived from OS03 owners + task nature. **Every task has both an A and an R**; the 6 K&S-internal tasks (conflict check, fee estimate, matter plan, term-sheet diary, flip step plan, close-out) are **A/R** — K&S both — shown as a split orange-A / blue-R cell. Built as a **drawn shape grid** (not a pptx table) so the split cell renders precisely. Build: `/tmp/build_raci_gantt2.py`. **Filed to Week 2** (the RACI teaching activity is W2 'The RACI you wish you had'; the task sequence is established in the Week-1 Gantt, so a worked W2 RACI is fine — Peter).
- All three visually verified against NexaCare; delivered as PDF (+pptx editable in repo `ostrel-ai/visual-collateral/`).
- **Library (30 Dec, revised)**: personas + K&S team profiles → **`Ostrel — Personas & profiles`** (folder cc…07, **renamed from 'Ostrel — Personas (cast reference)'** — Peter: stop using 'cast'; introduced W1 for stakeholder intros, used W2 for teams/leadership; linked to all 6 group projects + instructor). **Process map → `Ostrel — Week 3`** (`ostrel_process` source dir). **RACI → `Ostrel — Week 2 — Teams, leadership & communication`** (new `ostrel_raci` source dir; RACI moved out of ostrel_process into its `_superseded/`). Upload script FOLDERS updated accordingly. **Stale `Ostrel — Visual collateral` folder (cc…06) delete still PENDING** — the Supabase connector's destructive-op confirmation times out unanswered on each DELETE attempt (0 docs, 1 link; safe to delete when Peter approves the in-app prompt, or run the DELETE manually in the SQL editor).
- **Superseded/abandoned**: the claude.ai explorer artifact (9NEpysPtoU5WTpUHJREzLa) — Peter doesn't want a webpage; can be deleted. Stray un-mounted `backend/src/routes/caseView.ts` left on disk (deletion disabled) — inert, Peter can rm.
- **K&S team profiles** (built 30 Dec): **Ostrel_KS_Team_Profiles.docx** (+pdf) — matches NexaCare's `Kendry_Slate_Profiles.docx` narrative format exactly (Heading-1 name/role · bulleted Education / Practice Focus / Signature Traits · Heading-2 Life Story / Work Style / Communication & Psychological Safety / Behavior Under Pressure). Team is SHARED across both cases, so person-level narrative is reproduced faithfully (typos fixed: caregiver, buzz); the Ostrel-specific element is an added **"Role on the Ostrel matter"** bullet per person, keyed to process-map/RACI task numbers. Source = Ostrel matter brief OS01 staffing (Priya leads; O'Connell runs it; Aisha corporate/flip/ESS; Tom IP/open-source/privacy; Mia data room/ASIC; Bentley NOT staffed but watches the A$95k cap). All 7 of NexaCare's roster included — Lily Chen carried over with an honest "not staffed on this deal" role line (keeps her cross-references in David's/Aisha's narratives valid). Build: `/tmp/build_ks_profiles.py`. Ships the **.docx** (editable, like NexaCare) in the `ostrel_personas` source dir → `Ostrel — Personas & profiles`. NexaCare source read from `Desktop/LAWS/NexaCare case study/Personas and Profiles/Kendry_Slate_Profiles.docx`.


## 2026-12-31 — Ostrel AI course guides into the Instructors group
The two T1 2027 guides (Class & Reading Guide + Course Assessment Outline) **reference the Ostrel AI case study**, so they are Ostrel-only (Peter's correction — NOT shared/course-level across NexaCare).
- Folder **`Ostrel AI — Course guides`** (`cc000000-0000-4000-8000-000000000008`, owner pdombkins@gmail.com) linked to the **Ostrel** instructor project (`cc…02`) only. (Briefly mis-created as shared `LAWS3298 — Course guides` linked to both; renamed + NexaCare link removed.)
- Upload script: new FOLDERS key `course_guides` → that folder; source dir `_instructor_materials/course_guides/` holds the two latest .docx (copied from `~/Desktop/LAWS/LAWS3298/T1 2027/`). Script now takes **optional folder-key args** (`npx tsx scripts/upload_instructor_materials.ts course_guides` uploads only that key); no args = all. Script is idempotent (same filename → new version, not a duplicate).
- The Course Assessment Outline is Peter's own further-edited version (he reworked Class Participation wording, the 4-criterion rubric, 'O Week'/no-swap rule, merged timetable+Easter line, and a substantially revised Assessment 3). Banner graphic + images preserved; banner title updated in place to 'LAWS3298 (T1, 2027) — Legal Operations and Technology'.
