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
 * WHY IT LIVES IN backend/scripts/
 *   Node resolves bare imports ("dotenv", "@supabase/supabase-js") from the
 *   importing FILE's directory, not the working directory. Run it from outside
 *   backend/ and nothing resolves, whatever the cwd. It has to sit inside the
 *   package whose node_modules it uses.
 *
 * HOW TO RUN — the cd matters, dotenv reads .env from the working directory
 *   cd ~/mike-OSS/backend
 *   npx tsx scripts/upload_student_guides.ts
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
 *
 * NOTE: this package is CommonJS (no "type": "module"), so no top-level await
 * and no import.meta — use __dirname.
 */

import "dotenv/config";
import { readFile, access } from "node:fs/promises";
import { resolve } from "node:path";

import { createServerSupabase } from "../src/lib/supabase";
import { uploadFile, storageKey } from "../src/lib/storage";
import { docxToPdf, convertedPdfKey } from "../src/lib/convert";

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

const guidesDir = resolve(
  __dirname,
  "..",
  "..",
  "docs",
  "teaching",
  "nexacare-whitegum",
  "student-guides",
);

function requireEnv(): void {
  const missing = [
    "SUPABASE_URL",
    "SUPABASE_SECRET_KEY",
    "R2_ENDPOINT_URL",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_BUCKET_NAME",
  ].filter((k) => !process.env[k]);
  if (missing.length) {
    throw new Error(
      `Missing ${missing.join(", ")}. dotenv reads .env from the working directory — run this from ~/mike-OSS/backend.`,
    );
  }
}

// Lazy: createServerSupabase() reads env at call time, and we want requireEnv()
// to produce the readable error rather than a raw client failure at import.
let _db: ReturnType<typeof createServerSupabase> | null = null;
const db = () => (_db ??= createServerSupabase());

async function folderId(name: string): Promise<string> {
  const { data } = await db()
    .from("library_folders")
    .select("id")
    .eq("user_id", OWNER)
    .eq("library_kind", "file")
    .eq("name", name)
    .maybeSingle();
  if (data?.id) return data.id as string;

  const { data: made, error } = await db()
    .from("library_folders")
    .insert({ user_id: OWNER, library_kind: "file", name })
    .select("id")
    .single();
  if (error || !made)
    throw new Error(`could not create folder "${name}": ${error?.message}`);
  console.log(`  + created folder "${name}"`);
  return made.id as string;
}

/**
 * The document row for this filename in this folder, or null.
 *
 * ⚠️ THE EMBED MUST NAME THE FOREIGN KEY. There are TWO relationships between
 * `documents` and `document_versions` — `document_versions.document_id` and
 * `documents.current_version_id` — so a bare `document_versions(filename)`
 * is ambiguous and PostgREST refuses it rather than guessing.
 *
 * That refusal is an ERROR, not an empty result. This function used to
 * discard it (`const { data } = await ...`), so every run concluded "no
 * existing document" and inserted a duplicate — which is how eight guides
 * became sixteen on 2026-09-22, despite the header above claiming this
 * script is idempotent. The error is now fatal: a lookup that cannot run
 * must never be reported as "not found", because the caller's response to
 * "not found" is to create another copy.
 */
async function existingDoc(
  fid: string,
  filename: string,
): Promise<string | null> {
  const { data, error } = await db()
    .from("documents")
    .select("id, document_versions!document_versions_document_id_fkey(filename)")
    .eq("user_id", OWNER)
    .eq("library_folder_id", fid);
  if (error) {
    throw new Error(
      `existing-document lookup failed (${error.message}). Refusing to continue: ` +
        `treating this as "not found" would upload a duplicate.`,
    );
  }
  const rows = (data ?? []) as unknown as {
    id: string;
    document_versions: { filename: string }[];
  }[];
  for (const row of rows) {
    if (row.document_versions?.some((v) => v.filename === filename))
      return row.id;
  }
  return null;
}

async function putGuide(week: string): Promise<void> {
  const filename = `LAWS3850_Student_Guide_Week${week}.docx`;
  const bytes = await readFile(resolve(guidesDir, filename));
  const fid = await folderId(FOLDERS[week]);

  // Weeks 8 and 9 were seeded under an older filename. Match those too, so a run
  // adds a version to the existing document instead of a second identical guide.
  const ALIASES: Record<string, string> = {
    "8": "00-student-guide-week8.docx",
    "9": "00-student-guide-week9.docx",
  };
  let docId = await existingDoc(fid, filename);
  if (!docId && ALIASES[week]) docId = await existingDoc(fid, ALIASES[week]);
  const isNew = !docId;

  if (!docId) {
    const { data, error } = await db()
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
    if (error || !data)
      throw new Error(`document row failed: ${error?.message}`);
    docId = data.id as string;
  }

  // Source file, then the PDF rendition the viewer uses.
  const key = storageKey(OWNER, docId, filename);
  const ab = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
  await uploadFile(
    key,
    ab,
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  );

  // The PDF rendition. Prefer the copy committed to student-guides/pdf/ so this
  // does not need LibreOffice installed locally; fall back to converting.
  let pdfPath: string | null = null;
  let pdfSource = "";
  try {
    const prebuilt = resolve(guidesDir, "pdf", filename.replace(/\.docx$/, ".pdf"));
    let pdf: Buffer;
    try {
      await access(prebuilt);
      pdf = await readFile(prebuilt);
      pdfSource = "prebuilt";
    } catch {
      pdf = await docxToPdf(bytes);
      pdfSource = "converted";
    }
    const pdfKey = convertedPdfKey(OWNER, docId);
    await uploadFile(
      pdfKey,
      pdf.buffer.slice(
        pdf.byteOffset,
        pdf.byteOffset + pdf.byteLength,
      ) as ArrayBuffer,
      "application/pdf",
    );
    pdfPath = pdfKey;
  } catch (e) {
    console.warn(
      `  ! No PDF rendition for week ${week} (the guide still uploads):`,
      String(e),
    );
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
  if (verErr || !version)
    throw new Error(`version row failed: ${verErr?.message}`);

  await db()
    .from("documents")
    .update({
      current_version_id: version.id,
      status: "ready",
      updated_at: new Date().toISOString(),
    })
    .eq("id", docId);

  console.log(
    `  ✓ Week ${week.padStart(2)} → "${FOLDERS[week]}"  (${isNew ? "new" : `v${versionNumber}`}, ${(bytes.byteLength / 1024).toFixed(0)} KB${pdfPath ? `, pdf ${pdfSource}` : ", no pdf"})`,
  );
}

async function main(): Promise<void> {
  requireEnv();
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
