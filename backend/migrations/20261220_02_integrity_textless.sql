-- M05 — SHA-256 of every document object Rose writes, keyed by storage path.
-- Written by lib/storage.ts uploadFile() on each write (uploads, versions,
-- assistant edits, accept/reject, generated documents), so a rewrite in
-- place updates the hash too. Service-role only (RLS on, no policies).
create table if not exists public.storage_object_hashes (
  key text primary key,
  sha256 text not null,
  size_bytes bigint not null,
  written_at timestamptz not null default now()
);
alter table public.storage_object_hashes enable row level security;

-- M09 — pages of a PDF with no text layer (null = not measured).
alter table public.document_versions add column if not exists textless_page_count int;
