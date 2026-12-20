# Credits

Rose is a research and educational fork of Mike OSS (open-legal-products/mike, formerly willchen96/mike).

- **Mike OSS** — upstream project; features ported in the December 2026 sync (M01–M15) are adapted from its commits as noted in `docs/design/2026-12-20_mike-sync-features_design.md`. Upstream relicensed to MIT on 3 Dec 2026.
- **@docx-editor.dev/core** 2.37.0 (Apache-2.0) — headless Word engine for assistant edits as native tracked changes (M06). `backend/src/lib/docxEditEngine.ts`, `backend/src/lib/docxTrackedChanges.ts` and `backend/src/lib/chat/tools/editDocumentArgs.ts` are adapted from Mike OSS commit 7b93e3ea.
- **@pptx-editor.dev/core** and **@pptx-editor.dev/react** 0.9.1 — in-browser PowerPoint previews.
- **SheetJS** (xlsx 0.20.3, Apache-2.0) — vendored tarball in `backend/vendor` and `ks-frontend/vendor`.
- **pdfkit** with DejaVu fonts — PDF export.
