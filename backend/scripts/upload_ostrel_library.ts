/**
 * upload_ostrel_library.ts — put the Ostrel case-study documents into
 * the Rose Library, one Library folder per week.
 *
 * Same upload path as the app (R2 key convention, PDF rendition, document_versions
 * rows) — modelled on upload_student_guides.ts, including its fix for the
 * ambiguous documents↔document_versions embed (see existingDoc()).
 *
 * HOW TO RUN — the cd matters (dotenv reads .env from the working directory):
 *   cd ~/mike-OSS/backend
 *   npx tsx scripts/upload_ostrel_library.ts
 *
 * Optional: --only=A.docx,B.docx uploads just those files.
 *
 * Optional: add --index to also chunk + embed every document into the knowledge
 * base. OFF by default on purpose: the KB is not week-gated, so indexing would
 * let students search Week 7 findings in Week 2.
 *
 * SAFE TO RE-RUN: a document with the same filename in the same folder gets a
 * new VERSION, not a duplicate. Nothing is deleted.
 *
 * The folders must already exist (created by seed/ostrel_content.sql).
 * Folder visibility to students is controlled by seed/ostrel_release_week.sql,
 * which links each week's folder to the Ostrel projects in the week it is taught.
 *
 * CommonJS package: no top-level await, use __dirname.
 */

import "dotenv/config";
import { readFile, readdir, access } from "node:fs/promises";
import { resolve, basename } from "node:path";

import { createServerSupabase } from "../src/lib/supabase";
import { uploadFile, storageKey } from "../src/lib/storage";
import { convertedPdfKey } from "../src/lib/convert";
import { ingestDocument } from "../src/lib/knowledgeBase";

const OWNER = "a3e483e5-0e15-4eec-9bac-a41e364a7e30"; // pdombkins@gmail.com
const INDEX = process.argv.includes("--index");
// --only=a.docx,b.docx uploads just those files (new versions), so unchanged
// documents don't collect needless versions.
const ONLY = (process.argv.find((a) => a.startsWith("--only=")) || "").slice(7).split(",").map((x) => x.trim()).filter(Boolean);

const ROOT = resolve(__dirname, "..", "..", "docs", "teaching", "ostrel-ai");

/** Source directory → Library folder name (must match ostrel_content.sql). */
const FOLDERS: [string, string][] = [
  ["case-file", "Ostrel — Case file"],
  ["week1-library", "Ostrel — Week 1 — Scoping & estimating"],
  ["week2-library", "Ostrel — Week 2 — Teams, leadership & communication"],
  ["week3-library", "Ostrel — Week 3 — Process & design thinking"],
  ["week4-library", "Ostrel — Week 4 — Data, AI & legal technology"],
  ["week5-library", "Ostrel — Week 5 — Recap"],
  ["week7-library", "Ostrel — Week 7 — Demand management & right-sourcing"],
  ["week8-library", "Ostrel — Week 8 — Ethics, CX & EX"],
  ["week9-library", "Ostrel — Week 9 — Change management"],
  ["week10-library", "Ostrel — Week 10 — Group assessment"],
];

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function requireEnv(): void {
  const missing = [
    "SUPABASE_URL",
    "SUPABASE_SECRET_KEY",
    "R2_ENDPOINT_URL",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_BUCKET_NAME",
    ...(INDEX ? ["GEMINI_API_KEY"] : []),
  ].filter((k) => !process.env[k]);
  if (missing.length) {
    throw new Error(
      `Missing ${missing.join(", ")}. dotenv reads .env from the working directory — run this from ~/mike-OSS/backend.`,
    );
  }
}

let _db: ReturnType<typeof createServerSupabase> | null = null;
const db = () => (_db ??= createServerSupabase());

const ab = (b: Buffer) =>
  b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;

async function folderId(name: string): Promise<string> {
  const { data, error } = await db()
    .from("library_folders")
    .select("id")
    .eq("user_id", OWNER)
    .eq("name", name)
    .maybeSingle();
  if (error) throw new Error(`folder lookup failed: ${error.message}`);
  if (!data?.id)
    throw new Error(`Library folder "${name}" not found — run seed/ostrel_content.sql first.`);
  return data.id as string;
}

/** Existing document with this filename in this folder, or null.
 *  The embed MUST name the FK — two relationships exist between the tables,
 *  and an ambiguous embed is an error that must never be read as "not found". */
async function existingDoc(fid: string, filename: string): Promise<string | null> {
  const { data, error } = await db()
    .from("documents")
    .select("id, document_versions!document_versions_document_id_fkey(filename)")
    .eq("user_id", OWNER)
    .eq("library_folder_id", fid);
  if (error)
    throw new Error(`existing-document lookup failed (${error.message}); refusing to risk a duplicate.`);
  for (const row of (data ?? []) as unknown as { id: string; document_versions: { filename: string }[] }[]) {
    if (row.document_versions?.some((v) => v.filename === filename)) return row.id;
  }
  return null;
}

async function putDoc(dir: string, folderName: string, docxName: string): Promise<void> {
  const filename = docxName;
  const bytes = await readFile(resolve(ROOT, dir, "docx", docxName));
  const fid = await folderId(folderName);

  let docId = await existingDoc(fid, filename);
  const isNew = !docId;
  if (!docId) {
    const { data, error } = await db()
      .from("documents")
      .insert({ project_id: null, user_id: OWNER, status: "processing", library_kind: "file", library_folder_id: fid })
      .select("id")
      .single();
    if (error || !data) throw new Error(`document row failed: ${error?.message}`);
    docId = data.id as string;
  }

  const key = storageKey(OWNER, docId, filename);
  await uploadFile(key, ab(bytes), DOCX);

  let pdfPath: string | null = null;
  const prebuilt = resolve(ROOT, dir, "pdf", filename.replace(/\.docx$/, ".pdf"));
  try {
    await access(prebuilt);
    const pdf = await readFile(prebuilt);
    const pdfKey = convertedPdfKey(OWNER, docId);
    await uploadFile(pdfKey, ab(pdf), "application/pdf");
    pdfPath = pdfKey;
  } catch {
    console.warn(`  ! no pre-built PDF for ${filename} — uploading without a preview`);
  }

  const { data: last } = await db()
    .from("document_versions")
    .select("version_number")
    .eq("document_id", docId)
    .order("version_number", { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle();
  const versionNumber = ((last?.version_number as number | null) ?? 0) + 1;

  const { data: version, error: verErr } = await db()
    .from("document_versions")
    .insert({
      document_id: docId,
      storage_path: key,
      pdf_storage_path: pdfPath,
      source: isNew ? "upload" : "user_upload",
      version_number: versionNumber,
      filename,
      file_type: "docx",
      size_bytes: bytes.byteLength,
      page_count: null,
    })
    .select("id")
    .single();
  if (verErr || !version) throw new Error(`version row failed: ${verErr?.message}`);

  await db()
    .from("documents")
    .update({ current_version_id: version.id, status: "ready", updated_at: new Date().toISOString() })
    .eq("id", docId);

  if (INDEX) {
    // Index from the markdown source — same text, no LibreOffice needed.
    const md = await readFile(resolve(ROOT, dir, filename.replace(/\.docx$/, ".md")), "utf8");
    const { data: old } = await db()
      .from("kb_documents")
      .select("id")
      .eq("owner_id", OWNER)
      .eq("source", "library")
      .eq("source_ref", docId);
    for (const r of old ?? []) {
      await db().from("kb_chunks").delete().eq("document_id", r.id);
      await db().from("kb_documents").delete().eq("id", r.id);
    }
    await ingestDocument({ db: db(), ownerId: OWNER, title: filename, text: md, docType: "case_study", source: "library", sourceRef: docId });
  }

  console.log(`  ✓ ${filename}  (${isNew ? "new" : `v${versionNumber}`}${pdfPath ? ", pdf" : ""}${INDEX ? ", indexed" : ""})`);
}

async function main(): Promise<void> {
  requireEnv();
  console.log(`Uploading Ostrel documents from ${ROOT}${INDEX ? " (with KB indexing)" : ""}\n`);
  let n = 0;
  for (const [dir, folderName] of FOLDERS) {
    console.log(`${folderName}`);
    const files = (await readdir(resolve(ROOT, dir, "docx")))
      .filter((f) => f.endsWith(".docx"))
      .filter((f) => ONLY.length === 0 || ONLY.includes(f))
      .sort();
    for (const f of files) {
      await putDoc(dir, folderName, basename(f));
      n++;
    }
  }
  console.log(`\nDone: ${n} documents. Students see a week's folder only once
seed/ostrel_release_week.sql has been run for that week.`);
}

main().catch((e) => {
  console.error("\nFailed:", e);
  process.exit(1);
});
