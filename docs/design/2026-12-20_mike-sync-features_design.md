# Mike OSS sync — security, legal-quality and usability features

**Date:** 20 December 2026 · **Status:** being built (batch 1 — M01, M02, M03 — batch 2 — M05, M07, M08, M09 — batch 3 — M04 — batch 4 — M10, M11, M13, M14 — and batch 5 — M06, M12, M15 — built 20 Dec 2026; all M01–M15 built) · **Upstream:** `open-legal-products/mike` (formerly `willchen96/mike`)

Rose forked Mike OSS in July 2026. Upstream has had 1,884 commits since, including a full restructure (modules layout, workflows → "skills", organisation workspaces, job queues) and a relicence from AGPL-3.0 to MIT (3 Dec 2026). Re-basing is not viable; this document designs a **selective port** of the upstream features that strengthen Rose without disturbing its customisations (Jade/AustLII verification chain, Kendry & Slate, student groups and RBAC, the agent runtime and teaching content).

Each feature is given an ID (**M01–M15**) so it can be built on request in the usual way ("Design and build M04…").

## Already done (20 Dec 2026)

| Item | Upstream | Rose change |
|---|---|---|
| LibreOffice attack (CVE-2026-63278) | GHSA-vf5g-3jpp-hpfj, 2.2.0 | Hardened launcher; uploads never converted; Word/PowerPoint previewed in the browser; PDF export via pdfkit |
| Dependency advisories | #1084, #1085, #992 etc. | `npm audit` fixes, Vite 6.4.6, jsPDF 4.2.1, SheetJS 0.20.3, Node ≥ 22.24.0 |
| Compressed-body DoS before auth | GHSA-g683-x4qq-r6x6 | `inflate: false` on every JSON parser; 100 KB limit without a bearer token, 50 MB with one (`backend/src/index.ts`) |

## Design principles for every port

1. **Rose's rules win.** No feature may fetch AustLII automatically, widen a role's tool allowlist, bypass `assertMatterAccess()`/`ensureDocAccess()`, or read another group's data. The backend runs as service-role, so every new query applies scope in code.
2. **Port behaviour, not structure.** Upstream code lives in `backend/src/modules/…`; Rose keeps `routes/` + `lib/`. Each port re-implements the behaviour in Rose's layout, with upstream's tests used as a specification.
3. **Additive migrations only**, written to `backend/migrations/` and applied through the Supabase SQL editor, each idempotent (`if not exists`).
4. **Teaching content is protected.** Nothing here may delete or rewrite instructor-owned content, NexaCare/Ostrel seeded rows, or the K&S time ledger.
5. **Licence hygiene.** Upstream code from before 3 Dec 2026 is AGPL-3.0; from 3 Dec it is MIT. Rose stays AGPL-3.0, which can include MIT code. Third-party packages introduced (EigenPal editors) are Apache-2.0. Record each port in `CREDITS.md`.

---

## A. Security and privacy

### M01 — Record when stored credentials are used; delete students' unused credentials after 30 days (upstream #1063)

**Upstream:** adds `last_used_at` to every credential table, written at most hourly without waiting; a maintenance sweep deletes credentials idle longer than `STORED_CREDENTIAL_MAX_IDLE_DAYS`.

**Rose decision (Peter, 20 Dec):**
- **Instructor credentials are never deleted for being unused.** "Instructor" = any account with `user_profiles.is_admin = true` (today: Peter's three accounts). Use is still recorded.
- **Student credentials** (every non-admin account) are **deleted after 30 days without use**.

**Rose today:** `user_api_keys` (claude, gemini, openai, openrouter, courtlistener, moonshot, jev) and `user_mcp_connectors` + their OAuth token table have no use tracking. `user_pats` (MCP access tokens) already has `last_used_at`.

**Design**
- Migration `20261220_01_credential_last_used.sql`: `alter table … add column if not exists last_used_at timestamptz` on `user_api_keys`, `user_mcp_connectors` and the MCP OAuth token table; one row in `app_settings` recording `credential_tracking_started_at` = the migration time.
- `backend/src/lib/credentialUse.ts`: `markCredentialUsed(table, id)` — fire-and-forget update `where last_used_at is null or last_used_at < now() - interval '1 hour'`; errors logged, never thrown.
- Call sites: wherever a decrypted key or token is handed to a provider (`lib/llm/*` key resolution, Jev client, MCP client connect/call, PAT authentication). Listing models or showing settings does not count as use (upstream review finding).
- **Daily sweep** (`lib/credentialSweep.ts`, on the existing daily timer; `CREDENTIAL_SWEEP_DISABLED=1` turns it off):
  - Candidates: rows in `user_api_keys`, `user_mcp_connectors` (with their OAuth tokens) and `user_pats` whose owner is **not** an admin, and whose idle clock — `last_used_at`, or, if never used, the later of `created_at`/`updated_at` — is more than **30 days** old.
  - **Grace start:** nothing is deleted until 30 days after `credential_tracking_started_at`, so keys added before tracking began are not judged on missing data.
  - **Re-checks the owner's admin flag at sweep time**, so promoting an account to admin protects its keys immediately. (Rose does not record when an admin is demoted, so a demoted account's clock runs from its keys' last use.)
  - **Warning first:** at 23 days idle the student gets an in-app notification ("Your Claude API key hasn't been used for 23 days and will be removed on 27 Jan. Use it or re-add it later."). No email (Rose sends no notification email).
  - Each deletion writes an `audit_events` row (`credential_expired`, provider, owner, idle days — never the secret) and a notification to the student.
  - A student who returns simply re-adds the key; nothing else is lost.
- UI:
  - Account → API Keys: "Last used 3 days ago" / "Never used". For students, "Removed automatically after 30 days without use (on 27 Jan)". For instructors, no expiry text.
  - Admin → Users: read-only "Key last used" column and a count of keys due for removal this week.
- Exports (M04) include `last_used_at` without the secret.

**Effort:** S–M · **Acceptance:** a chat with Peter's own key updates `last_used_at` within the hour and his keys are never candidates; a student key idle 31 days (past the grace start) is deleted by the next sweep after a warning at day 23; promoting that student to admin before the sweep keeps the key.

### M02 — MCP redirects re-validated hop by hop (upstream #386)

**Upstream bug, present in Rose:** `guardedFetch` in `backend/src/lib/mcp/client.ts` calls `fetch(…, { redirect: "manual" })` and returns the 3xx unchanged. OAuth discovery for any connector that redirects fails; and the obvious "fix" (`redirect: "follow"`) would let a public URL bounce to a private address the guard never checked.

**Design:** follow redirects manually inside `guardedFetch`:
- GET/HEAD only (never replay a POST body); maximum 5 hops.
- Each `Location` resolved against the current URL and passed through `validateRemoteMcpUrl()` (HTTPS, DNS re-resolution, private/link-local/metadata ranges refused).
- Drop `Authorization` and cookies when the origin changes.
- Port upstream's `client.ssrf.test.ts` cases (public → private bounce refused; same-origin redirect followed; header stripped cross-origin).

**Effort:** S

### M03 — Bounded document parsing (GHSA-9ghw class)

**Upstream advisory:** a 196 KB `.docx` whose `word/document.xml` inflates to 64 MB parsed for 36 s at 1.5 GB RSS on the API's event loop; a 13.6 KB PDF took 231 s. Upstream routes every user-document read through an isolated parser process with memory ceiling, deadline and admission control.

**Rose today:** mammoth/JSZip and pdf.js run in-process on uploads, tabular extraction (`lib/extractText.ts`), `read_document`, KB indexing, playbook review and pre-flight. Railway runs one Node process for everyone.

**Design (Railway-compatible, no `prlimit`):**
1. **Cheap pre-checks before any parse** (`lib/parseGuards.ts`):
   - ZIP packages: read the central directory (already implemented as `zipDirectoryNames` in `convert.ts`); refuse if total uncompressed size > 150 MB, any single entry > 100 MB, compression ratio > 100:1 on `word/document.xml`/slides, or > 5,000 entries.
   - PDF: page count via pdf.js metadata only; refuse > 2,000 pages.
2. **Parse in a worker thread** (`lib/extraction/worker.ts`) using `node:worker_threads` with `resourceLimits: { maxOldGenerationSizeMb: 512 }` and a 60 s deadline (`worker.terminate()`), so a hostile file costs one worker, not the event loop.
3. **Admission control:** at most 2 concurrent parse workers; others queue (simple in-process semaphore), returning 503 "busy, retry" past 30 s wait.
4. **Truncate during parse**, not after: stop pdf.js page iteration and mammoth output once 2,000,000 characters are reached.
5. Failures surface as "This file couldn't be read safely (too large when unpacked)" rather than a hang.

**Effort:** M · **Acceptance:** upstream's PoC files are refused or finish within the deadline while a concurrent `GET /version` stays under 200 ms.

### M04 — Privacy & Data: export and delete every feature's data (upstream #1091/#1092)

**Rose today:** Account → Privacy & Data exports the account, chats and tabular reviews (`GET /user/export`, `/user/chats/export`, `/user/tabular-reviews/export`) and deletes account/chats/projects/reviews.

**Design**
- **"Export all data"** (one ZIP of JSON files, built by `lib/userDataExport.ts` in the background and delivered as a download notification): profile and settings; projects the user owns (+ member lists); library folders, documents (metadata + version list with M05 hashes, signed URLs valid 24 h for the files); chats and messages; tabular reviews + cells; agent runs, steps, reviews and completion reports; verification reports and assertions; lists; clauses, playbooks + rules, workflows the user owns; notifications; API-key metadata (provider, created, last used — **never** secrets); MCP connectors (URL and settings, never tokens); audit events where the user is the actor; **K&S**: the user's own `performed_by` time entries, tasks and events (read-only copy).
- **Per-feature export buttons** for Projects, Library, Playbooks & clauses, Workflows.
- **Per-feature "Delete all"** for Library, Playbooks & clauses, Workflows, Agent runs — each following the same rules as single-item delete (owner only; RBAC checked per row).
- **"Delete all data"** runs every per-feature delete and keeps the account.
- **K&S time entries (Peter, 20 Dec):** students have full edit rights over their own time entries — those they recorded (`performed_by` = the student) — including deleting them, on their group's matter and their own rows on the shared matter. "Delete all data" therefore includes them, after a confirmation that names how many entries and matters are affected.
- **Protected, never deletable by a student here:** instructor-owned teaching content they can only read, and shared-matter (NexaCare) rows they did not create, including all seeded rows. The UI says plainly that these are kept and why.
- Audit: each export/delete records an `audit_events` row.

**Effort:** M–L

### M05 — Content hashes on document versions + signed project export manifest (upstream 562a8139)

**Design**
- Migration: `document_versions.content_sha256 text` (+ index). Every write path (`handleDocumentUpload`, version upload, assistant edits, generated documents, upload script) computes SHA-256 of the stored bytes.
- One-off backfill script `backend/scripts/backfill_version_hashes.ts` (Peter runs it; reads each object from R2).
- `GET /projects/:id/export-manifest` (project editors+): JSON listing every document version (id, filename, version number, size, SHA-256, uploaded by, uploaded at), the tracked-change accept/reject trail, and a SHA-256 over a canonical form of the body.
- **Unsigned at first (Peter, 20 Dec):** the manifest carries its SHA-256 digest and is labelled "unsigned — detects accidental change, not deliberate tampering". The code path for an Ed25519 signature (`MANIFEST_SIGNING_KEY`, signature over `"rose-manifest-v1\0" + digest`, public key at `GET /manifest-signing-key`) is left as a documented later step and not built now.
- UI: "Download integrity manifest" in the project actions menu; version list shows the short hash.

**Teaching value:** chain-of-custody and evidential integrity of electronic documents, usable in a Week 4/8 exercise ("prove this is the version you reviewed").

**Effort:** M

---

## B. Legal-quality features

### M06 — Assistant edits as native Word tracked changes (upstream 7b93e3ea)

**Upstream:** `edit_document` writes through the Apache-2.0 `@docx-editor.dev/core` engine run headlessly on the server: substitutions, insert/delete paragraph, font changes, list numbering that follows; each change an ordinary Word revision; the open editor replays the edit as one undo step.

**Rose today:** `lib/docxTrackedChanges.ts` rewrites document XML for substitutions only; `DocxView` (docx-preview) renders `w:ins`/`w:del`; accept/reject via `document_edits`.

**Design — two phases** (engine approved by Peter, 20 Dec)
- **Phase 1 (backend):** add `@docx-editor.dev/core` to the backend; new `lib/docxEngine.ts` wrapping it headlessly. Extend the `edit_document` schema with `insert_paragraph` (after/before anchor, `format_like`), `delete_paragraph`, `set_font`. Keep `docxTrackedChanges.ts` as the fallback when the engine refuses a package. Accept/reject continues to work on `w:id`s. Partner review and agent drafting steps gain these operations automatically through the existing tool.
- **Phase 2 (frontend, optional):** replace `DocxView` with the EigenPal docx viewer in read mode (same vendor as the PPTX viewer just adopted), enabling in-place undo/replay. Only if Phase 1 shows docx-preview's rendering of the richer revisions is inadequate.
- Run through M03's worker for parsing.

**Effort:** L (Phase 1 M–L; Phase 2 M) · **Risk:** engine bundle size in the backend; test against the Ostrel/NexaCare precedents.

### M07 — `cite_sources` tool, one quote per citation, and missing-citation follow-up (upstream #931, #965, 1f39f630)

**Rose today:** the model ends its answer with a `<CITATIONS>` block parsed in `lib/chat/streaming.ts`; a citation may carry several quotes; markers the model forgets to back stay as plain `[2]`.

**Design**
- New tool `cite_sources({ entries: [{ ref, document_id | source, quote, page? }] })` — one quote per entry, a `ref` used once per call; returns `{ recorded, rejected[] }` so the model can correct itself.
- Prompt change: "record each [N] with cite_sources before or as you write it; side-by-side markers when a claim rests on several quotes."
- **Follow-up step:** when an answer finishes with `[N]` markers lacking a recorded citation, run one extra model step offering only `cite_sources` and naming the missing refs; nothing it writes is shown; never repeated; failure leaves the answer as is.
- `<CITATIONS>` parser kept as a fallback for one release, then removed.
- Case-law citations: `cite_sources` accepts a `case` entry (MNC + pinpoint) that is routed to the existing Jade/AustLII verification chain — **no change to that chain**.
- Frontend: citation pills unchanged in look; a bubble above the highlighted quote steps previous/next (replacing the per-citation card).

**Effort:** M

### M08 — Server-side verification of document quotes, and visible "unverified" quotes (upstream a05e2956, 2fc7a6da)

**Design**
- `lib/chat/verifyCitations.ts`: for each document quote, locate it in the document's extracted text: exact → whitespace/case-tolerant → punctuation-tolerant. Result per quote: `verified`, `repaired` (the exact source excerpt replaces a near-miss), or `unverified`; aggregate per citation.
- Stored on `chat_messages.citations` (no migration; JSON field) and streamed with the citation event.
- UI: unverified quotes get an amber "Not found in source" marker on the pill and in the document panel; a message-level note when any quote is unverified.
- Applies to chat, project chat, tabular cell citations and agent-step outputs; feeds the partner reviewer as evidence of inference level.
- Complements, not replaces, Deep-verify (C024): this checks document quotes automatically; C024 keeps the human Jade/AustLII path for case law.

**Teaching value:** directly supports the Week 4 "AI-assisted research note" exercise — students see which quotes the model could not ground.

**Effort:** S–M (pairs naturally with M07)

### M09 — Flag PDFs without a text layer (upstream cf5fa985, 8e8cac43)

**Design**
- Migration: `document_versions.textless_page_count int` (null = not measured). Measured during upload extraction (pages whose text content is empty) — inside M03's worker.
- `read_document`: a fully scanned PDF returns a notice instead of empty `[Page N]` markers; a partly scanned one names the pages without text ahead of the extracted text.
- UI: amber "!" on the file icon in DocTable and the side panel ("5 of 12 pages have no text layer — the assistant can't read them"). Workflow pre-flight already flags scanned PDFs; it reads the stored count instead of re-parsing.

**Effort:** S

---

## C. Usability

### M10 — Tabular review: pause, no concurrent or stale runs, folder-grouped rows (upstream 31ed3bc0, 8ee91e6a, 5f996cf6, 6ae1f98d)

**Design**
- Migration: `tabular_reviews.run_id uuid`, `run_status text check (in ('idle','running','paused','cancelled'))`.
- `POST /tabular-review/:id/generate` sets a new `run_id` and refuses (409) while another run is `running`; each cell write checks it still belongs to the current `run_id` (stale writes dropped).
- `POST /tabular-review/:id/pause` / `resume`: workers finish the cell in hand and stop; resume continues pending cells only.
- Rows grouped by the document's project subfolder or linked Library folder (Rose's virtual folders), collapsible group headers, counts per group; export keeps the grouping.
- UI: Pause/Resume button, run state chip, and a "another run is in progress" notice.

**Effort:** M

### M11 — Library pagination (upstream 86aeccd9, d64e3d70)

**Design:** `GET /library/:kind` gains `limit` (default 100) / `cursor` (name + id keyset) and returns `next_cursor`; folders always returned in full; DocTable loads further pages on scroll; search goes server-side when a page is incomplete. Linked-folder documents in projects paginate the same way.

**Effort:** S–M

### M12 — Two chats side by side (upstream 27b9ed90)

**Design:** `?side=<chatId>` on `/assistant/chat/[id]` and the project chat page; chat column split from the document panel, which is shared; drag-to-resize divider; "Load chat" in the second chat's menu. Mobile: one chat at a time with a switcher.

**Effort:** M

### M13 — Quote and annotate assistant responses (upstream #623)

**Design:** selecting text in an assistant response opens Copy / Ask / Annotate-and-ask. The excerpt (and note) is inserted into the composer as a pill and sent as a leading blockquote in the message text — **no storage or wire change**. Sent messages render the blockquote as the same pill. Works in assistant, project and tabular chats.

**Effort:** S–M

### M14 — Response style and language (upstream 663d3b16, 190f0a2f, 48df0f40)

**Rose today:** free-text personal context (`user_profiles.personal_context`, C033) and org context already cover upstream's "custom instructions".

**Design:** `user_profiles.response_style jsonb` (sparse: verbosity, headers, lists, tone) and `response_language text` (tag-checked; default **English (Australia)** for every user and cohort (Peter, 20 Dec), with English (UK/US), te reo Māori and the upstream list). Each chosen value adds one line to the system prompt after org context and before personal context. Account → Features gains a "Response style" section. Admin can set a cohort default (org_context precedence preserved).

**Effort:** S

### M15 — Per-user dark mode (upstream 00f6ad75)

**Design:** `user_profiles.dark_mode boolean default false`; `PATCH /user/profile`; UserProfileContext toggles `.dark` on the root; a `.dark` palette covering Rose's semantic tokens and the hardcoded neutrals. The K&S iframe receives the theme via the existing RouteBridge postMessage channel and applies it. PDF/DOCX/PPTX canvases stay light (documents print white).

**Effort:** M (mostly CSS coverage across ~40 pages)

---

## Recommended order

| Phase | Features | Why first |
|---|---|---|
| 1 — security | **M02, M03, M01** | Closes the remaining upstream advisory class (M03) and an SSRF gap (M02) before T1 2027 cohorts upload files |
| 2 — integrity & citations | **M05, M07 + M08, M09** | Strongest teaching value; M07/M08 share the citation pipeline |
| 3 — privacy | **M04** | Needs the decision above; benefits from M05 hashes |
| 4 — workflow UX | **M10, M11, M13, M14** | Independent, low risk |
| 5 — larger UX | **M06, M12, M15** | Largest effort; M06 Phase 2 only if needed |

## Decisions

1. **M04 — decided:** students have full edit rights over their own K&S time entries, including deletion.
2. **M05 — decided:** ship unsigned manifests first; Ed25519 signing (`MANIFEST_SIGNING_KEY`) can be added later without other changes.
3. **M14 — decided:** default response language English (Australia) for every cohort.
4. **M06 — decided:** add the EigenPal Word engine `@docx-editor.dev/core` (Apache-2.0) to the backend.
