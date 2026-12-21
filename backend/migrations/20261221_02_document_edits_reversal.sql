alter table public.document_edits add column if not exists reverses_edit_id uuid references public.document_edits(id) on delete set null;
create index if not exists document_edits_reverses_idx on public.document_edits(reverses_edit_id);
