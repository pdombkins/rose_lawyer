/**
 * M05 — project integrity manifest (Mike OSS 562a8139, adapted; unsigned
 * by decision, 20 Dec 2026).
 *
 * Lists every live version of every document in a project (its own and
 * those linked in from the Library) with the SHA-256 of the bytes Rose
 * holds, plus the tracked-change accept/reject trail, and a SHA-256 over a
 * canonical form of the whole body. The hash for each object comes from
 * storage_object_hashes (recorded at write time); one missing there is
 * computed from storage now and recorded, and marked as such.
 *
 * Unsigned: the digest shows whether a file or the manifest has changed by
 * accident. It does not prove the manifest came from Rose — anyone holding
 * both could edit them together. Ed25519 signing can be added later.
 */

import { createHash } from "node:crypto";
import { downloadFile } from "./storage";
import type { createServerSupabase } from "./supabase";

type Db = ReturnType<typeof createServerSupabase>;

export const MANIFEST_FORMAT = "rose-integrity-manifest/1";

/** Canonical JSON: object keys sorted, no whitespace — stable across runs. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  const o = value as Record<string, unknown>;
  return `{${Object.keys(o)
    .filter((k) => o[k] !== undefined)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${canonicalJson(o[k])}`)
    .join(",")}}`;
}

export async function buildProjectManifest(
  db: Db,
  project: { id: string; name?: string | null },
  documents: { id: string; is_linked?: boolean }[],
  generatedBy: string,
) {
  const docIds = documents.map((d) => d.id);
  const [{ data: versions }, { data: edits }, { data: docsMeta }] = await Promise.all([
    db
      .from("document_versions")
      .select("id, document_id, version_number, filename, file_type, size_bytes, source, storage_path, created_at")
      .in("document_id", docIds.length ? docIds : ["00000000-0000-0000-0000-000000000000"])
      .is("deleted_at", null)
      .order("created_at", { ascending: true }),
    db
      .from("document_edits")
      .select("document_id, version_id, change_id, status, created_at, resolved_at")
      .in("document_id", docIds.length ? docIds : ["00000000-0000-0000-0000-000000000000"])
      .order("created_at", { ascending: true }),
    db
      .from("documents")
      .select("id, current_version_id, user_id")
      .in("id", docIds.length ? docIds : ["00000000-0000-0000-0000-000000000000"]),
  ]);

  const keys = [...new Set((versions ?? []).map((v) => v.storage_path as string).filter(Boolean))];
  const { data: hashRows } = await db
    .from("storage_object_hashes")
    .select("key, sha256, size_bytes, written_at")
    .in("key", keys.length ? keys : ["-"]);
  const hashByKey = new Map((hashRows ?? []).map((h) => [h.key as string, h as { sha256: string; size_bytes: number; written_at: string }]));

  // Fill any missing hash from storage now (older uploads), and record it.
  for (const key of keys) {
    if (hashByKey.has(key)) continue;
    const bytes = await downloadFile(key);
    if (!bytes) continue;
    const buf = Buffer.from(bytes);
    const row = { key, sha256: createHash("sha256").update(buf).digest("hex"), size_bytes: buf.byteLength, written_at: new Date().toISOString() };
    await db.from("storage_object_hashes").upsert(row);
    hashByKey.set(key, { ...row, written_at: `${row.written_at} (computed at manifest time)` });
  }

  const currentById = new Map((docsMeta ?? []).map((d) => [d.id as string, d.current_version_id as string | null]));
  const linked = new Set(documents.filter((d) => d.is_linked).map((d) => d.id));

  const body = {
    format: MANIFEST_FORMAT,
    signature: "unsigned",
    note: "Detects accidental change to the files or to this manifest. Not signed: it does not prove the manifest was produced by Rose.",
    project: { id: project.id, name: project.name ?? null },
    generated_at: new Date().toISOString(),
    generated_by: generatedBy,
    documents: documents.map((d) => ({
      document_id: d.id,
      linked_from_library: linked.has(d.id),
      current_version_id: currentById.get(d.id) ?? null,
      versions: (versions ?? [])
        .filter((v) => v.document_id === d.id)
        .map((v) => {
          const h = hashByKey.get(v.storage_path as string);
          return {
            version_id: v.id,
            version_number: v.version_number,
            filename: v.filename,
            file_type: v.file_type,
            source: v.source,
            created_at: v.created_at,
            size_bytes: h?.size_bytes ?? v.size_bytes ?? null,
            sha256: h?.sha256 ?? null,
            hash_recorded_at: h?.written_at ?? null,
          };
        }),
      tracked_changes: (edits ?? [])
        .filter((e) => e.document_id === d.id)
        .map((e) => ({
          version_id: e.version_id,
          change_id: e.change_id,
          status: e.status,
          created_at: e.created_at,
          resolved_at: e.resolved_at,
        })),
    })),
  };
  const digest = createHash("sha256").update(canonicalJson(body)).digest("hex");
  return { ...body, manifest_sha256: digest };
}
