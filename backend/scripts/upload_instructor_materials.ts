/**
 * upload_instructor_materials.ts — upload the lecturer-only materials
 * (instructor guides, runsheets, the Class & Reading Guide; answer keys are
 * inside the instructor guides) into the two INSTRUCTOR-ONLY Library folders.
 *
 * These folders are linked ONLY to the instructor projects (Ostrel AI —
 * Instructor materials / NexaCare — Instructor materials), which are granted
 * to the "Instructors & reviewers" group — so students never see them.
 *
 * HOW TO RUN (cd matters — dotenv reads .env from the working directory):
 *   cd ~/mike-OSS/backend
 *   npx tsx scripts/upload_instructor_materials.ts
 *
 * SAFE TO RE-RUN: same filename in the same folder gets a new VERSION, not a
 * duplicate. Nothing is deleted. The folders must already exist.
 */
import "dotenv/config";
import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { createServerSupabase } from "../src/lib/supabase";
import { uploadFile, storageKey } from "../src/lib/storage";

const OWNER = "a3e483e5-0e15-4eec-9bac-a41e364a7e30"; // pdombkins@gmail.com
const ROOT = resolve(__dirname, "..", "..", "docs", "teaching", "_instructor_materials");
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** source subdir → instructor Library folder name (must match the DB). */
const FOLDERS: [string, string][] = [
  ["ostrel", "Ostrel — Instructor materials (guides, runsheets, answer keys)"],
  ["nexacare", "NexaCare — Instructor materials (guides, runsheets, answer keys)"],
  // Visual collateral releases to students per the relevant week (like the rest
  // of the case materials). Personas & profiles introduced Week 1 (stakeholders),
  // used Week 2 (teams/leadership). Process map = Week 3. RACI = Week 2
  // (same task sequence as the Week-1 matter plan / Gantt).
  ["ostrel_personas", "Ostrel — Personas & profiles"],
  ["ostrel_process", "Ostrel — Week 3 — Process & design thinking"],
  ["ostrel_raci", "Ostrel — Week 2 — Teams, leadership & communication"],
  // Ostrel AI course guides (Class & Reading Guide + Course Assessment Outline) —
  // these reference the Ostrel AI case study, so Ostrel-only (linked to the Ostrel
  // instructor project; NOT shared with NexaCare).
  ["course_guides", "Ostrel AI — Course guides"],
];

const MIME: Record<string, string> = {
  docx: DOCX,
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  pdf: "application/pdf",
};

function requireEnv(): void {
  const missing = ["SUPABASE_URL", "SUPABASE_SECRET_KEY", "R2_ENDPOINT_URL", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET_NAME"].filter(
    (k) => !process.env[k],
  );
  if (missing.length)
    throw new Error(`Missing ${missing.join(", ")}. Run this from ~/mike-OSS/backend so dotenv finds .env.`);
}

let _db: ReturnType<typeof createServerSupabase> | null = null;
const db = () => (_db ??= createServerSupabase());
const ab = (b: Buffer) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;

async function folderId(name: string): Promise<string> {
  const { data, error } = await db().from("library_folders").select("id").eq("user_id", OWNER).eq("name", name).maybeSingle();
  if (error) throw new Error(`folder lookup failed: ${error.message}`);
  if (!data?.id) throw new Error(`Library folder "${name}" not found.`);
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

async function putDoc(absPath: string, folderName: string, filename: string): Promise<void> {
  const ext = (filename.split(".").pop() || "docx").toLowerCase();
  const mime = MIME[ext] ?? DOCX;
  const bytes = await readFile(absPath);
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
  await uploadFile(key, ab(bytes), mime);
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
      pdf_storage_path: null,
      source: isNew ? "upload" : "user_upload",
      version_number: versionNumber,
      filename,
      file_type: ext,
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
  console.log(`  ✓ ${filename}  (${isNew ? "new" : `v${versionNumber}`})`);
}

async function main(): Promise<void> {
  requireEnv();
  console.log(`Uploading instructor-only materials from ${ROOT}\n`);
  let n = 0;
  const only = process.argv.slice(2).filter((a) => !a.startsWith("-"));
  for (const [dir, folderName] of FOLDERS) {
    if (only.length && !only.includes(dir)) continue;
    const srcDir = resolve(ROOT, dir);
    const files = (await readdir(srcDir)).filter((f) => /\.(docx|pptx|pdf)$/i.test(f));
    console.log(`${folderName}  (${files.length} files)`);
    for (const f of files) {
      await putDoc(resolve(srcDir, f), folderName, f);
      n++;
    }
    console.log("");
  }
  console.log(`Done — ${n} documents uploaded.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
