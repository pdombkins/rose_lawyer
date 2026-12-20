/**
 * M04 — Privacy & Data: export and delete every feature's data (Mike OSS
 * #1091/#1092, adapted for Rose's teaching setup).
 *
 * Rules that carry the safety:
 *  - Everything is keyed on the caller's own id. Teaching content a student
 *    can only read (owned by the instructor) is never touched.
 *  - K&S: a student's own time entries (performed_by = them) are theirs to
 *    delete (Peter, 20 Dec 2026), on their group's matter and on the shared
 *    matter. Seeded rows have performed_by NULL so can never match. Tasks
 *    are NOT deleted: deleting one cascades to everyone's time on it.
 *  - Instructor accounts (anyone who created a user_group) cannot bulk-
 *    delete: their rows ARE the class's teaching content.
 */

import JSZip from "jszip";
import type { createServerSupabase } from "./supabase";
import { getSignedUrl } from "./storage";
import {
  buildUserAccountExport,
  buildUserChatsExport,
  buildUserTabularReviewsExport,
} from "./userDataExport";
import {
  deleteAllUserChats,
  deleteAllUserTabularReviews,
  deleteUserProjects,
  deleteDocumentVersionFiles,
} from "./userDataCleanup";

type Db = ReturnType<typeof createServerSupabase>;
type Row = Record<string, unknown>;

export const EXPORT_FEATURES = ["projects", "library", "knowledge", "workflows"] as const;
export const DELETE_FEATURES = ["library", "knowledge", "workflows", "agent-runs", "ks-time"] as const;
export type ExportFeature = (typeof EXPORT_FEATURES)[number];
export type DeleteFeature = (typeof DELETE_FEATURES)[number];

async function rows(q: PromiseLike<{ data: unknown; error: { message: string } | null }>, ctx: string): Promise<Row[]> {
  const { data, error } = await q;
  if (error) throw new Error(`${ctx}: ${error.message}`);
  return (data as Row[]) ?? [];
}
const ids = (r: Row[]) => r.map((x) => x.id as string).filter(Boolean);
const none = ["00000000-0000-0000-0000-000000000000"];
const orNone = (a: string[]) => (a.length ? a : none);

export async function isInstructorAccount(db: Db, userId: string): Promise<boolean> {
  const { count } = await db.from("user_groups").select("id", { count: "exact", head: true }).eq("created_by", userId);
  return (count ?? 0) > 0;
}

// ---------------------------------------------------------------- exports

async function exportProjects(db: Db, userId: string) {
  const projects = await rows(db.from("projects").select("*").eq("user_id", userId), "projects");
  const pids = orNone(ids(projects));
  const [members, folders, docs, lists] = await Promise.all([
    rows(db.from("project_members").select("*").in("project_id", pids), "project_members"),
    rows(db.from("project_subfolders").select("*").in("project_id", pids), "project_subfolders"),
    rows(db.from("documents").select("id, project_id, folder_id, status, created_at, current_version_id").in("project_id", pids), "documents"),
    rows(db.from("list_items").select("*").in("project_id", pids), "list_items"),
  ]);
  return { projects, members, folders, documents: await withVersions(db, docs), list_items: lists };
}

async function withVersions(db: Db, docs: Row[]) {
  const versions = await rows(
    db.from("document_versions").select("id, document_id, version_number, filename, file_type, size_bytes, source, storage_path, created_at").in("document_id", orNone(ids(docs))).is("deleted_at", null),
    "document_versions",
  );
  const hashes = await rows(
    db.from("storage_object_hashes").select("key, sha256").in("key", versions.map((v) => v.storage_path as string).filter(Boolean).concat("-")),
    "hashes",
  );
  const hashBy = new Map(hashes.map((h) => [h.key as string, h.sha256 as string]));
  const out = [];
  for (const d of docs) {
    const vs = [];
    for (const v of versions.filter((x) => x.document_id === d.id)) {
      const key = v.storage_path as string;
      vs.push({
        version_id: v.id,
        version_number: v.version_number,
        filename: v.filename,
        file_type: v.file_type,
        size_bytes: v.size_bytes,
        source: v.source,
        created_at: v.created_at,
        sha256: hashBy.get(key) ?? null,
        download_url_valid_24h: key ? await getSignedUrl(key, 86400, String(v.filename ?? "")) : null,
      });
    }
    const current = vs.find((v) => v.version_id === d.current_version_id) ?? vs[vs.length - 1];
    out.push({ ...d, filename: current?.filename ?? null, versions: vs });
  }
  return out;
}

async function exportLibrary(db: Db, userId: string) {
  const [folders, docs] = await Promise.all([
    rows(db.from("library_folders").select("*").eq("user_id", userId), "library_folders"),
    rows(db.from("documents").select("id, library_folder_id, library_kind, status, created_at, current_version_id").eq("user_id", userId).is("project_id", null), "documents"),
  ]);
  return { folders, documents: await withVersions(db, docs) };
}

async function exportKnowledge(db: Db, userId: string) {
  const [playbooks, clauses, kb] = await Promise.all([
    rows(db.from("playbooks").select("*").eq("owner_id", userId), "playbooks"),
    rows(db.from("clauses").select("id, title, agreement_type, body, guidance, tags, created_at, updated_at, project_id").eq("owner_id", userId), "clauses"),
    rows(db.from("kb_documents").select("*").eq("owner_id", userId), "kb_documents"),
  ]);
  const rules = await rows(db.from("playbook_rules").select("*").in("playbook_id", orNone(ids(playbooks))), "playbook_rules");
  return { playbooks: playbooks.map((p) => ({ ...p, rules: rules.filter((r) => r.playbook_id === p.id) })), clauses, knowledge_base_documents: kb };
}

async function exportWorkflows(db: Db, userId: string) {
  const workflows = await rows(db.from("workflows").select("*").eq("user_id", userId), "workflows");
  const shares = await rows(db.from("workflow_shares").select("workflow_id, shared_with_email, allow_edit, created_at").in("workflow_id", orNone(ids(workflows))), "workflow_shares");
  return { workflows, shares };
}

export async function buildFeatureExport(db: Db, userId: string, feature: ExportFeature) {
  const body =
    feature === "projects" ? await exportProjects(db, userId)
    : feature === "library" ? await exportLibrary(db, userId)
    : feature === "knowledge" ? await exportKnowledge(db, userId)
    : await exportWorkflows(db, userId);
  return { exported_at: new Date().toISOString(), feature, ...body };
}

/** One ZIP of JSON files covering every feature. */
export async function buildFullExportZip(db: Db, userId: string, email?: string | null): Promise<Buffer> {
  const zip = new JSZip();
  const put = (name: string, v: unknown) => zip.file(name, JSON.stringify(v, null, 2));
  const safe = async (name: string, fn: () => Promise<unknown>) => {
    try { put(name, await fn()); } catch (err) { put(name.replace(/\.json$/, ".error.json"), { error: err instanceof Error ? err.message : String(err) }); }
  };
  await safe("account.json", () => buildUserAccountExport(db, userId, email ?? undefined));
  await safe("chats.json", () => buildUserChatsExport(db, userId, email ?? undefined));
  await safe("tabular-reviews.json", () => buildUserTabularReviewsExport(db, userId, email ?? undefined));
  for (const f of EXPORT_FEATURES) await safe(`${f}.json`, () => buildFeatureExport(db, userId, f));
  await safe("agent-runs.json", async () => {
    const runs = await rows(db.from("agent_runs").select("*").eq("owner_id", userId), "agent_runs");
    const steps = await rows(db.from("agent_steps").select("*").in("run_id", orNone(ids(runs))), "agent_steps");
    return runs.map((r) => ({ ...r, steps: steps.filter((s) => s.run_id === r.id) }));
  });
  await safe("verification-reports.json", async () => {
    const reps = await rows(db.from("verification_reports").select("*").eq("owner_id", userId), "verification_reports");
    const as = await rows(db.from("verification_assertions").select("*").in("report_id", orNone(ids(reps))), "verification_assertions");
    return reps.map((r) => ({ ...r, assertions: as.filter((a) => a.report_id === r.id) }));
  });
  await safe("notifications.json", () => rows(db.from("notifications").select("*").eq("user_id", userId), "notifications"));
  await safe("credentials.json", async () => ({
    note: "Metadata only. Keys, tokens and secrets are never exported.",
    api_keys: await rows(db.from("user_api_keys").select("provider, created_at, updated_at, last_used_at").eq("user_id", userId), "user_api_keys"),
    mcp_connectors: await rows(db.from("user_mcp_connectors").select("id, name, transport, server_url, enabled, created_at, last_used_at").eq("user_id", userId), "user_mcp_connectors"),
    access_tokens: await rows(db.from("user_pats").select("id, name, created_at, last_used_at, revoked_at").eq("user_id", userId), "user_pats"),
  }));
  await safe("audit-events.json", () => rows(db.from("audit_events").select("*").eq("actor_id", userId).order("created_at", { ascending: false }).limit(5000), "audit_events"));
  await safe("kendry-slate.json", async () => {
    const ks = db.schema("ks");
    return {
      note: "Records you entered in Kendry & Slate (read-only copy).",
      time_entries: await rows(ks.from("time_entries").select("*").eq("performed_by", userId), "ks.time_entries"),
      tasks: await rows(ks.from("tasks").select("*").eq("performed_by", userId), "ks.tasks"),
      calendar_events: await rows(ks.from("calendar_events").select("*").eq("performed_by", userId), "ks.calendar_events"),
    };
  });
  zip.file("README.txt", [
    "Rose data export",
    `Generated ${new Date().toISOString()}`,
    "",
    "Each .json file covers one feature. Document download links inside projects.json and library.json are valid for 24 hours.",
    "Not included: secrets (API keys, tokens), teaching content shared with you by your instructor, and other people's records.",
  ].join("\n"));
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

// ---------------------------------------------------------------- summary

export async function dataSummary(db: Db, userId: string) {
  const c = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const head = { count: "exact" as const, head: true };
  const ks = db.schema("ks");
  const timeRows = await rows(ks.from("time_entries").select("matter_id").eq("performed_by", userId), "ks.time_entries");
  return {
    instructor: await isInstructorAccount(db, userId),
    counts: {
      chats: await c(db.from("chats").select("id", head).eq("user_id", userId)),
      projects: await c(db.from("projects").select("id", head).eq("user_id", userId)),
      tabular_reviews: await c(db.from("tabular_reviews").select("id", head).eq("user_id", userId)),
      library_documents: await c(db.from("documents").select("id", head).eq("user_id", userId).is("project_id", null)),
      playbooks: await c(db.from("playbooks").select("id", head).eq("owner_id", userId)),
      clauses: await c(db.from("clauses").select("id", head).eq("owner_id", userId)),
      workflows: await c(db.from("workflows").select("id", head).eq("user_id", userId)),
      agent_runs: await c(db.from("agent_runs").select("id", head).eq("owner_id", userId)),
      verification_reports: await c(db.from("verification_reports").select("id", head).eq("owner_id", userId)),
      ks_time_entries: timeRows.length,
      ks_time_matters: new Set(timeRows.map((r) => r.matter_id)).size,
    },
  };
}

// ---------------------------------------------------------------- deletes

async function del(q: PromiseLike<{ error: { message: string } | null }>, ctx: string) {
  const { error } = await q;
  if (error) throw new Error(`${ctx}: ${error.message}`);
}

export async function deleteFeature(db: Db, userId: string, feature: DeleteFeature): Promise<number> {
  if (feature === "library") {
    const docs = ids(await rows(db.from("documents").select("id").eq("user_id", userId).is("project_id", null), "documents"));
    for (let i = 0; i < docs.length; i += 500) await del(db.from("list_items").update({ document_id: null }).in("document_id", docs.slice(i, i + 500)), "list_items");
    await deleteDocumentVersionFiles(db, docs);
    for (let i = 0; i < docs.length; i += 500) await del(db.from("documents").delete().in("id", docs.slice(i, i + 500)), "documents");
    await del(db.from("kb_documents").delete().eq("owner_id", userId).eq("source", "library"), "kb_documents");
    await del(db.from("library_folders").delete().eq("user_id", userId).is("parent_folder_id", null), "library_folders");
    await del(db.from("library_folders").delete().eq("user_id", userId), "library_folders");
    return docs.length;
  }
  if (feature === "knowledge") {
    const n = (await rows(db.from("playbooks").select("id").eq("owner_id", userId), "playbooks")).length
      + (await rows(db.from("clauses").select("id").eq("owner_id", userId), "clauses")).length;
    await del(db.from("playbooks").delete().eq("owner_id", userId), "playbooks");
    await del(db.from("clauses").delete().eq("owner_id", userId), "clauses");
    await del(db.from("kb_documents").delete().eq("owner_id", userId), "kb_documents");
    return n;
  }
  if (feature === "workflows") {
    const wf = ids(await rows(db.from("workflows").select("id").eq("user_id", userId), "workflows"));
    if (wf.length) await del(db.from("tabular_reviews").update({ workflow_id: null }).in("workflow_id", wf), "tabular_reviews");
    await del(db.from("workflow_blueprints").delete().eq("owner_id", userId), "workflow_blueprints");
    await del(db.from("hidden_workflows").delete().eq("user_id", userId), "hidden_workflows");
    await del(db.from("workflows").delete().eq("user_id", userId), "workflows");
    return wf.length;
  }
  if (feature === "agent-runs") {
    const runs = ids(await rows(db.from("agent_runs").select("id").eq("owner_id", userId), "agent_runs"));
    if (runs.length) await del(db.from("list_items").update({ agent_run_id: null }).in("agent_run_id", runs), "list_items");
    await del(db.from("agent_runs").delete().eq("owner_id", userId), "agent_runs");
    await del(db.from("verification_reports").delete().eq("owner_id", userId), "verification_reports");
    return runs.length;
  }
  // ks-time — only rows the student recorded; seeded rows have performed_by NULL.
  const ks = db.schema("ks");
  const own = ids(await rows(ks.from("time_entries").select("id").eq("performed_by", userId), "ks.time_entries"));
  for (let i = 0; i < own.length; i += 500) await del(ks.from("time_entries").delete().in("id", own.slice(i, i + 500)).eq("performed_by", userId), "ks.time_entries");
  return own.length;
}

/** Everything except the account itself. */
export async function deleteAllData(db: Db, userId: string) {
  const result: Record<string, number> = {};
  await deleteAllUserChats(db, userId);
  result.tabular_reviews = await deleteAllUserTabularReviews(db, userId);
  result.projects = await deleteUserProjects(db, userId);
  for (const f of DELETE_FEATURES) result[f] = await deleteFeature(db, userId, f);
  await del(db.from("notifications").delete().eq("user_id", userId), "notifications");
  return result;
}
