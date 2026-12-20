alter table public.document_edits add column if not exists w_ids text[];
alter table public.document_edits add column if not exists op text;
