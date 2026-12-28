/**
 * upload_student_guides.ts — put each week's student guide into the Rose Library.
 *
 * WHY THIS EXISTS
 *   The student guides live in the repo, but students read them inside Rose.
 *   This puts a copy of each week's guide into that week's shared Library
 *   folder, using the application's own upload path — same R2 key convention,
 *   same LibreOffice PDF rendition, same document_versions rows — so the files
 *   behave exactly as if they had been dragged in through the UI.
 *
 * HOW TO RUN
 *   cd ~/mike-OSS/backend
 *   npx tsx ../docs/teaching/nexacare-whitegum/seed/upload_student_guides.ts
 *
 *   Needs backend/.env (Supabase service key + R2 credentials) and network
 *   access, so it runs on your Mac rather than in an assistant sandbox.
 *
 *   The PDF rendition (what the Library preview shows) needs LibreOffice.
 *   convert.ts now looks in /Applications/LibreOffice.app, so a normal Mac
 *   install is found automatically; anywhere else, set SOFFICE_BINARY_PATH.
 *   Without it the guides still upload — they just have no preview.
 *
 * SAFE TO RE-RUN
 *   Idempotent. Creates a week folder only if missing. If a guide with the same
 *   filename is already in that folder it uploads a NEW VERSION of the existing
 *   document rather than creating a duplicate, so links and any KB indexing
 *   survive. Nothing is ever deleted.
 */

import "dotenv/config";
import { readFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { createServerSupabase } from "../../../../backend/src/lib/supabase";
import { uploadFile, storageKey } from "../../../../backend/src/lib/storage";
import { docxToPdf, convertedPdfKey } from "../../../../backend/src/lib/convert";

const OWNER = "a3e483e5-0e15-4eec-9bac-a41e364a7e30"; // pdombkins@gmail.com

/** Week number → the Library folder it belongs in. */
const FOLDERS: Record<string, string> = {
  "1": "Week 1 — Scoping & estimating",
  "2": "Week 2 — Teams, leadership & communication",
  "3": "Week 3 — Process optimisation & design thinking",
  "4": "Week 4 — Data, AI & legal technology",
  "7": "Week 7 — Demand management & right-sourcing",
  "8": "Week 8 — Ethics, CX & EX",
  "9": "Week 9 — Change management",
  "10": "Week 10 — Group assessment",
};

const here = dirname(fileURLToPath(import.meta.url));
const guidesDir = resolve(here, "..", "student-guides");

const db = createServerSupabase();

async function folderId(name: string): Promise<string> {
  const { data } = await db
    .from("library_folders")
    .select("id")
    .eq("user_id", OWNER)
    .eq("library_kind", "file")
    .eq("name", name)
    .maybeSingle();
  if (data?.id) return data.id as string;

  const { data: made, error } = await db
    .from("library_folders")
    .insert({ user_id: OWNER, library_kind: "file", name })
    .select("id")
    .single();
  if (error || !made) throw new Error(`could not create folder "${name}": ${error?.message}`);
  console.log(`  + created folder "${name}"`);
  return made.id as string;
}

/** The document row for this filename in this folder, or null. */
async function existingDoc(fid: string, filename: string): Promise<string | null> {
  const { data } = await db
    .from("documents")
    .select("id, document_versions(filename)")
    .eq("user_id", OWNER)
    .eq("library_folder_id", fid);
  for (const row of (data ?? []) as { id: string; document_versions: { filename: string }[] }[]) {
    if (row.document_versions?.some((v) => v.filename === filename)) return row.id;
  }
  return null;
}

async function putGuide(week: string): Promise<void> {
  const filename = `LAWS3850_Student_Guide_Week${week}.docx`;
  const bytes = await readFile(resolve(guidesDir, filename));
  const fid = await folderId(FOLDERS[week]);

  let docId = await existingDoc(fid, filename);
  const isNew = !docId;

  if (!docId) {
    const { data, error } = await db
      .from("documents")
      .insert({
        project_id: null,
        user_id: OWNER,
        status: "processing",
        library_kind: "file",
        library_folder_id: fid,
      })
      .select("id")
      .single();
    if (error || !data) throw new Error(`document row failed: ${error?.message}`);
    docId = data.id as string;
  }

  // Source file, then the PDF rendition the viewer uses.
  const key = storageKey(OWNER, docId, filename);
  const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  await uploadFile(key, ab, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");

  let pdfPath: string | null = null;
  try {
    const pdf = await docxToPdf(bytes);
    const pdfKey = convertedPdfKey(OWNER, docId);
    await uploadFile(
      pdfKey,
      pdf.buffer.slice(pdf.byteOffset, pdf.byteOffset + pdf.byteLength) as ArrayBuffer,
      "application/pdf",
    );
    pdfPath = pdfKey;
  } catch (e) {
    console.warn(`  ! PDF conversion failed for week ${week} (file still uploads):`, String(e));
  }

  const { data: last } = await db
    .from("document_versions")
    .select("version_number")
    .eq("document_id", docId)
    .order("version_number", { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle();
  const versionNumber = ((last?.version_number as number | null) ?? 0) + 1;

  const { data: version, error: verErr } = await db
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

  await db
    .from("documents")
    .update({
      current_version_id: version.id,
      status: "ready",
      updated_at: new Date().toISOString(),
    })
    .eq("id", docId);

  console.log(
    `  ✓ Week ${week.padStart(2)} → "${FOLDERS[week]}"  (${isNew ? "new" : `v${versionNumber}`}, ${(bytes.byteLength / 1024).toFixed(0)} KB${pdfPath ? ", pdf ok" : ", no pdf"})`,
  );
}

async function main(): Promise<void> {
  console.log(`Uploading student guides from ${guidesDir}\n`);
  for (const week of ["1", "2", "3", "4", "7", "8", "9", "10"]) {
    await putGuide(week);
  }
  console.log(`
Done. Each week folder now holds its guide.

Students reach these through the teaching-owner read path in
backend/src/lib/teachingContent.ts — they can read unfiled content owned by the
creator of a group they belong to. That works only while the LAWS3850 groups are
created by this account, so if you rebuild the groups, rebuild them as yourself.`);
}

main().catch((e) => {
  console.error("\nFailed:", e);
  process.exit(1);
});
