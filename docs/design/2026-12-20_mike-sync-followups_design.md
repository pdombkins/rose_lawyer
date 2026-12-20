# Mike sync follow-ups — design (F1–F5)

**Date:** 20 December 2026 · **Status:** decided 21 Dec 2026 · F1–F4 built 21 Dec · F5 stage 1 built 21 Dec, stage 2 (replay) pending · **Parent:** `2026-12-20_mike-sync-features_design.md` (M01–M15, all built)

These close the five gaps left deliberately when M01–M15 were built. Each section says what Rose does today (checked against the code on 20 Dec), the design, and the effort. Decisions that are Peter's to make are collected at the end.

---

## F1 — Quote checking for tabular review cells (completes M08)

**Rose today.** Two kinds of citation in tabular reviews, neither checked:
1. *Cell citations.* The extraction prompt makes the model write `[[page:N||quote:…]]` inside a cell's `summary` and `reasoning` (`routes/tabular.ts` ~186–191, 2069, 2270). The text goes straight into `tabular_cells.content`.
2. *Tabular-chat citations.* The review chat's `<CITATIONS>` block points at cells (`col_index`, `row_index`, `quote`), turned into `tabular_citation` annotations by `extractTabularAnnotations` (~1625). M08 skipped these because the chat passes its own `buildCitations`.

**Design.**
- **Cell citations — checked at write time.** In `/generate`, `/regenerate-cell` and `tabularAsk`, the document's extracted text (`markdown`) is already in scope when `writeCell` runs. A new `lib/tabular/verifyCellCitations.ts` finds every `[[page:N||quote:…]]` in `summary` and `reasoning` and runs M08's `matchQuote` against that text:
  - `verified` — left as is;
  - `repaired` — the exact excerpt from the document replaces the model's wording inside the marker;
  - `unverified` — left as written.
  - Results stored on the cell's content JSON as `citation_checks: [{ field, page, quote, status, original_quote? }]` (no migration; `content` is already JSON). A cell with any unverified quote gains `citations_unverified: true`.
- **Chat citations — checked on the way out.** `extractTabularAnnotations` already has the `tabularStore` with every cell's `summary`. Each annotation's `quote` is checked against its cell's summary with `matchQuote` and gains `verification`. Cheap (no I/O).
- **Frontend.** `TabularCell` / `pillUtils` give an unverified citation pill the same amber ring and "Not found in source" tooltip as M08 (`UNVERIFIED_PILL`); a small amber dot on the cell corner when `citations_unverified`. Excel export adds a "Quotes not found in source" column only when at least one cell has one.
- **Older cells** are not re-checked (no re-extraction of every document); a cell gets checked the next time it is generated or refreshed.

**Teaching hook.** Students reviewing a tabular extraction see exactly which cells rest on quotes the document doesn't contain — the Week 8 tabular exercise gains a built-in "check the machine" step.

**Effort:** S–M.

---

## F2 — Quote and annotate in the tabular review chat (completes M13)

**Rose today.** `TRChatPanel.tsx` has its own composer (`TRChatInput`, ~440, plain `value`/`textarea`, `onSubmit(value: string)`), its own message renderer (`TRAssistantMessage`, ~204) and its own scroll container (`messagesContainerRef`, ~819). None of M13's pieces are wired in.

**Design.** Reuse M13 unchanged:
- `TRAssistantMessage` root gets `data-quote-source`.
- `QuoteSelectionMenu` mounted inside the TR chat's messages container (fixed-position, so placement inside the scroll area is fine).
- `TRChatInput` gains the same `quotes` state, the `QuotePill` list above the textarea, and `buildQuotedMessage(quotes, typed)` on submit; exposed through a small `forwardRef` handle `{ addQuote }` like `ChatInputHandle`.
- The TR chat's user-message renderer uses `parseQuotedMessage` to show the pill.
- **Extra for tabular:** selecting text inside an *expanded cell* (TRSidePanel) also offers "Ask in chat", prefilled with the quote and a note naming the cell (`Column — Document`). This is the natural question in a review: "why does this cell say X?"

No backend change (the quote travels as a leading blockquote, as in M13).

**Effort:** S.

---

## F3 — Side-by-side chats in project chats (completes M12)

**Rose today.** `SideBySideChats` wraps the standalone assistant page only. The project chat page (`projects/[id]/assistant/chat/[chatId]/page.tsx`) is a separate ~1,300-line page with ~25 pieces of state (project documents panel, tabs, edit cards, workflow modal) rather than `ChatView`, so the second chat can't simply be another copy of that page.

**Design.**
- **Generalise `SideBySideChats`:** take `basePath` (for building `?side=` URLs), `pickerChats` (the chats to offer) and `renderSide(chatId)` instead of hard-coding the assistant route and `SideChat`.
- **Project page:** wrap its returned tree in `SideBySideChats` with `basePath = /projects/:id/assistant/chat/:chatId`, the picker limited to **this project's chats** (a second chat from another matter in the same view would invite cross-matter confusion — and for students, ethical-wall confusion), and `renderSide` returning a `ProjectSideChat`.
- **`ProjectSideChat`:** `useAssistantChat({ chatId, projectId })` + `ChatView`, with `ChatView` gaining an optional `projectId` prop that it passes to `ChatInput` (so `@`-attach and uploads use the project) and through to `handleChat`. Its document panel opens project documents the same way the standalone view opens attached ones.
- **Shared document panel (the part M12 left out).** One `DocumentPanelContext` at the split's level owns the open tabs; both columns' citation clicks open into it, rendered once on the right of the split. Applies to the assistant page too, so both versions behave the same. On mobile the panel stays a full-screen overlay as now.

**Effort:** M (most of it the shared panel; the project wiring alone is S).

---

## F4 — Class default for response style and language (completes M14)

**Rose today.** `user_profiles.response_style` / `response_language`; `null` language falls back to `en-AU` in `responseStyleLines`. Admin analytics has a `user_profiles.cohort` field, but **no user has a cohort set (0 of 40)** — the real unit Rose uses for a class is `user_groups` (six "LAWS3850 T3 2026 – Group A–F" groups plus "Demo", each with `created_by` = the instructor).

**Design.**
- **Where the default lives:** a new `user_groups.response_defaults jsonb` (`{ language?, style? }`), set per group. Admin → Student groups gains a "Response style" control on each group and an **"Apply to all my groups"** button (writes the same value to every group the instructor created), which covers the course-wide case without a new "course" table.
- **Precedence**, resolved in `getOrgContextForUser`:
  1. the student's own choice (`user_profiles.response_*`, where set);
  2. their group's default (if they're in several groups with different defaults, the most recently updated group wins — and the Admin screen warns when a student's groups disagree);
  3. organisation default — new `app_settings.response_defaults`, set on Admin → Workspace knowledge;
  4. `en-AU`, no style lines.
- **"Use class default".** Students' Language and style selects gain a first option, "Class default (English (Australia))" etc., which clears their own value back to `null`. Today the UI always writes a language on any change; that changes to write `null` when the class default is chosen.
- **Locking (optional, see decisions).** A per-group `locked: true` makes the group default override the student's choice and greys out the student's selects with "Set by your instructor".

**Effort:** S–M.

---

## F5 — In-browser Word viewer with tracked-change replay (M06 Phase 2)

**Rose today.** `DocxView.tsx` (~500 lines) renders with `docx-preview`, with Rose's own handling to make `w:ins`/`w:del` visible and quote highlighting (`highlightDocxQuote.ts`). After an assistant edit, the panel reloads the new file — scroll position and any open selection are lost. The backend engine (M06) already returns a `replay` (`DocxEditReplay`: author, steps, text digest) but `runEditDocument` discards it.

**Upstream (7b93e3ea)** replaced docx-preview with `EigenpalDocxRenderer` (`@docx-editor.dev/react`'s `DocxEditor`), plus `docxReplay.ts` to apply the engine's steps to the open document, `DocxReviewActions`/`DocxReviewPanel` for accept/reject inside the document, and `useDocxAutosave`.

**Design — read-and-review mode only.**
- **Package:** `@docx-editor.dev/react` pinned **2.37.0**, the same version as the backend engine. The replay steps are only guaranteed to land identically when both sides run the same engine version, so they move together from now on (a note in `package.json` comments / CLAUDE.md).
- **Bundle:** the engine is large (~11 MB unpacked). It loads only through `LazyViews` (`next/dynamic`, `ssr: false`), so it never enters the Cloudflare Worker bundle, and only when a Word document is opened.
- **Viewer:** new `EigenpalDocxRenderer` used by `DocxView` when the engine opens the file; **docx-preview stays as the fallback** (engine refuses the package, or the user turns it off — see decisions). Editing tools hidden; the document is read-only to the user.
- **Revisions in place:** tracked changes render as Word does (coloured, struck-through), with Accept / Reject on hover over each revision — calling the existing accept/reject route (which already resolves `w_ids` through `resolveDocxRevisions`), so the EditCards in the chat and the in-document buttons stay in sync.
- **Replay instead of reload:** the backend stores the replay on the version (`document_versions.edit_replay jsonb`, new) and adds it to the `doc_edited` event. When the open document's bytes are the edit's parent, the viewer applies the steps to the live document — no reload, scroll and selection kept — then compares the text digest; any mismatch falls back to loading the new file.
- **Quote highlighting:** citations open to the quote via the engine's search API instead of `highlightDocxQuote`.
- **Dark mode:** the viewer sits inside `[data-keep-light]` like the other canvases.
- **Not included:** typing in the document, autosave (`useDocxAutosave`). Rose's model is "the assistant proposes, the user accepts or rejects"; free editing would need conflict handling with the assistant's versions and is a separate decision.

**Effort:** M–L. **Risk:** rendering differences from docx-preview on the teaching precedents — test against the NexaCare leases, MediTrax MSA and the Ostrel term sheet/charter before switching the default.

---

## Recommended order

| Order | Item | Why |
|---|---|---|
| 1 | **F1** | Directly extends the strongest teaching feature (M08); small |
| 2 | **F2** | Small; pairs with F1 (ask about an unverified cell quote) |
| 3 | **F4** | Small; needs the decision below before T1 2027 groups are created |
| 4 | **F3** | Medium; the shared panel benefits both chat pages |
| 5 | **F5** | Largest; ship behind the fallback and switch the default after testing |

## Decisions (Peter, 21 Dec 2026)

1. **F1** — an unverified quote does **not** change the cell's flag; amber marker only.
2. **F3** — the second chat in a project is limited to that project's chats.
3. **F4** — instructors can lock a group's default (per group, off by default).
4. **F5** — the new Word viewer is the **default from the start**; docx-preview remains only as the automatic fallback when the engine cannot open a file.
