/**
 * upload_cyber_docs.ts — put the Week 4–5 cyber-drill documents into the
 * Rose Library (both case studies). Same upload path as the app; new VERSION
 * on re-run, never a duplicate. NEVER indexed into the KB (the Week-4 bundle
 * carries a planted prompt injection; it must not become searchable content).
 *
 *   cd ~/mike-OSS/backend
 *   npx tsx scripts/upload_cyber_docs.ts
 *
 * Folders must already exist: the NexaCare Week-5 folder is created by
 * seed/week5_cyber_folder.sql; the others pre-exist.
 */
import "dotenv/config";
import { readFile, access } from "node:fs/promises";
import { resolve, basename } from "node:path";
import { createServerSupabase } from "../src/lib/supabase";
import { uploadFile, storageKey } from "../src/lib/storage";
import { convertedPdfKey } from "../src/lib/convert";

const OWNER = "a3e483e5-0e15-4eec-9bac-a41e364a7e30";
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const TEACH = resolve(__dirname, "..", "..", "docs", "teaching");

// [absolute docx path, Library folder name]
const ITEMS: [string, string][] = [
  [`${TEACH}/nexacare-whitegum/week4-library/docx/Whitegum_DD_Response_Bundle_3.docx`, "Week 4 — Data, AI & legal technology"],
  [`${TEACH}/nexacare-whitegum/week5-library/docx/00-student-guide-week5.docx`, "Week 5 — Cyber security & incident response"],
  [`${TEACH}/ostrel-ai/week4-library/docx/Ostrel_SeriesA_Disclosure_Schedules.docx`, "Ostrel — Week 4 — Data, AI & legal technology"],
  [`${TEACH}/ostrel-ai/week5-library/docx/OS_Student_Guide_Week5.docx`, "Ostrel — Week 5 — Recap"],
];

let _db: ReturnType<typeof createServerSupabase> | null = null;
const db = () => (_db ??= createServerSupabase());
const ab = (b: Buffer) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;

function requireEnv(): void {
  const miss = ["SUPABASE_URL", "SUPABASE_SECRET_KEY", "R2_ENDPOINT_URL", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET_NAME"].filter((k) => !process.env[k]);
  if (miss.length) throw new Error(`Missing ${miss.join(", ")}. Run from ~/mike-OSS/backend (dotenv reads ./.env).`);
}

async function folderId(name: string): Promise<string> {
  const { data, error } = await db().from("library_folders").select("id").eq("user_id", OWNER).eq("name", name).maybeSingle();
  if (error) throw new Error(`folder lookup failed: ${error.message}`);
  if (!data?.id) throw new Error(`Library folder "${name}" not found — run the folder seed first.`);
  return data.id as string;
}

async function existingDoc(fid: string, filename: string): Promise<string | null> {
  const { data, error } = await db()
    .from("documents")
    .select("id, document_versions!document_versions_document_id_fkey(filename)")
    .eq("user_id", OWNER)
    .eq("library_folder_id", fid);
  if (error) throw new Error(`existing-document lookup failed (${error.message}); refusing to risk a duplicate.`);
  for (const row of (data ?? []) as unknown as { id: string; document_versions: { filename: string }[] }[]) {
    if (row.document_versions?.some((v) => v.filename === filename)) return row.id;
  }
  return null;
}

async function putDoc(path: string, folderName: string): Promise<void> {
  const filename = basename(path);
  await access(path);
  const bytes = await readFile(path);
  const fid = await folderId(folderName);
  let docId = await existingDoc(fid, filename);
  const isNew = !docId;
  if (!docId) {
    const { data, error } = await db().from("documents").insert({ project_id: null, user_id: OWNER, status: "processing", library_kind: "file", library_folder_id: fid }).select("id").single();
    if (error || !data) throw new Error(`document row failed: ${error?.message}`);
    docId = data.id as string;
  }
  const key = storageKey(OWNER, docId, filename);
  await uploadFile(key, ab(bytes), DOCX);
  let pdfPath: string | null = null;
  const prebuilt = path.replace(/docx\/([^/]+)\.docx$/, "pdf/$1.pdf");
  try {
    await access(prebuilt);
    await uploadFile(convertedPdfKey(OWNER, docId), ab(await readFile(prebuilt)), "application/pdf");
    pdfPath = convertedPdfKey(OWNER, docId);
  } catch { /* no preview — fine */ }
  const { data: last } = await db().from("document_versions").select("version_number").eq("document_id", docId).order("version_number", { ascending: false, nullsFirst: false }).limit(1).maybeSingle();
  const versionNumber = ((last?.version_number as number | null) ?? 0) + 1;
  const { data: version, error: verErr } = await db().from("document_versions").insert({
    document_id: docId, storage_path: key, pdf_storage_path: pdfPath, source: isNew ? "upload" : "user_upload",
    version_number: versionNumber, filename, file_type: "docx", size_bytes: bytes.byteLength, page_count: null,
  }).select("id").single();
  if (verErr || !version) throw new Error(`version row failed: ${verErr?.message}`);
  await db().from("documents").update({ current_version_id: version.id, status: "ready", updated_at: new Date().toISOString() }).eq("id", docId);
  console.log(`  ✓ ${filename} → "${folderName}" (${isNew ? "new" : `v${versionNumber}`}${pdfPath ? ", pdf" : ", no pdf"})`);
}

async function main(): Promise<void> {
  requireEnv();
  console.log("Uploading Week 4–5 cyber-drill documents\n");
  for (const [path, folder] of ITEMS) await putDoc(path, folder);
  console.log("\nDone. The Week-4 bundle is intentionally NOT indexed into the KB.");
}
main().catch((e) => { console.error(e); process.exit(1); });
