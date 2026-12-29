/**
 * Rose ↔ Kendry & Slate links (29 Dec 2026, "level 1" integration).
 *
 * A K&S matter and its Rose project(s) are joined by `ks.matter_projects`
 * (migration 20260731_01). NexaCare has one Rose project PER GROUP, pinned by
 * `group_id`; every other matter has one project with `group_id` null.
 *
 * Both lookups here are access-checked, because the backend is service-role
 * and RLS does not apply:
 *   - matter → project returns only a project the caller can open, preferring
 *     the one pinned to the caller's own group (so a NexaCare student lands in
 *     their group's workspace, never another group's).
 *   - project → matter returns a matter only if the caller may read it.
 */

import { createServerSupabase } from "./supabase";
import { KS, accessibleMatterIds } from "./ks";
import { checkProjectAccess } from "./access";
import { listUserGroupIds } from "./groupAccess";

type Db = ReturnType<typeof createServerSupabase>;

type LinkRow = { matter_id: string; project_id: string; group_id: string | null };

export type KsMatterRef = { id: string; title: string; shared_teaching: boolean };

/** The Rose project the caller should use for a K&S matter, or null. */
export async function projectForMatter(
    db: Db,
    userId: string,
    userEmail: string | null | undefined,
    matterId: string,
): Promise<{ project_id: string; project_name: string } | null> {
    const { matterIds } = await accessibleMatterIds(userId);
    if (!matterIds.includes(matterId)) return null;

    const { data } = await KS()
        .from("matter_projects")
        .select("matter_id, project_id, group_id")
        .eq("matter_id", matterId);
    const rows = (data ?? []) as LinkRow[];
    if (rows.length === 0) return null;

    const myGroups = new Set(await listUserGroupIds(userId, userEmail, db));
    const ranked = [
        ...rows.filter((r) => r.group_id && myGroups.has(r.group_id)),
        ...rows.filter((r) => !r.group_id),
        ...rows.filter((r) => r.group_id && !myGroups.has(r.group_id)),
    ];
    for (const r of ranked) {
        const access = await checkProjectAccess(r.project_id, userId, userEmail ?? null, db);
        if (!access.ok) continue;
        const { data: p } = await db
            .from("projects")
            .select("name")
            .eq("id", r.project_id)
            .maybeSingle();
        return {
            project_id: r.project_id,
            project_name: (p as { name?: string } | null)?.name ?? "Project",
        };
    }
    return null;
}

/** The K&S matter a Rose project belongs to, if the caller may read it. */
export async function matterForProject(
    userId: string,
    projectId: string,
): Promise<KsMatterRef | null> {
    const { data } = await KS()
        .from("matter_projects")
        .select("matter_id")
        .eq("project_id", projectId);
    const ids = ((data ?? []) as { matter_id: string }[]).map((r) => r.matter_id);
    if (ids.length === 0) return null;
    const { matterIds } = await accessibleMatterIds(userId);
    const readable = ids.filter((id) => matterIds.includes(id));
    if (readable.length === 0) return null;
    const { data: m } = await KS()
        .from("matters")
        .select("id, title, shared_teaching")
        .eq("id", readable[0])
        .maybeSingle();
    if (!m) return null;
    const row = m as { id: string; title: string; shared_teaching: boolean | null };
    return { id: row.id, title: row.title, shared_teaching: !!row.shared_teaching };
}

/**
 * System-prompt section for a project chat whose project is a K&S matter.
 * Without it the model has to ask (or guess) which matter "this matter" is.
 */
export function ksMatterPromptSection(matter: KsMatterRef): string {
    return [
        "KENDRY & SLATE MATTER FOR THIS PROJECT:",
        `This project is the Rose workspace for the K&S matter "${matter.title}" (matter_id ${matter.id}).`,
        `"This matter", "the matter" and "our tasks/time" mean that matter: pass matter_id ${matter.id} to the ks_* tools without asking which matter is meant.`,
        "When the user's message names a task id, act on that task. Tasks on this matter live in Kendry & Slate — use ks_list_tasks / ks_create_task / ks_update_task for them.",
        matter.shared_teaching
            ? "This is the shared teaching matter: anyone may add, but only rows the user created can be changed or deleted."
            : "",
    ]
        .filter(Boolean)
        .join("\n");
}

/**
 * One home for tasks: on a project that is a K&S matter's workspace, a
 * "task" list item becomes a K&S task on the matter instead of a Rose list
 * row. Returns null when the project is not a K&S matter (the caller then
 * falls back to an ordinary Rose list item). Facts and deadlines stay in Rose.
 *
 * Goes through ksCreateTask, so membership, the shared-matter append-only
 * rule, the duplicate-title guard and `performed_by` attribution all apply.
 */
export async function createMatterTaskForProject(
    userId: string,
    projectId: string,
    args: { title: string; detail?: string | null; dueAt?: string | null; ownerName?: string | null },
): Promise<{ matter: KsMatterRef; id: string; confirmation: string; link: string } | null> {
    const matter = await matterForProject(userId, projectId);
    if (!matter) return null;
    const { ksCreateTask } = await import("./ksWrites");
    const row = (await ksCreateTask(userId, {
        matter_id: matter.id,
        title: args.title,
        description: args.detail ?? undefined,
        due_date: args.dueAt ?? undefined,
        assigned_to_name: args.ownerName ?? undefined,
    })) as { id: string; confirmation?: string; link: string; title: string };
    return {
        matter,
        id: row.id,
        link: row.link,
        confirmation:
            row.confirmation ??
            `Created task "${row.title}" (id ${row.id}) on ${matter.title}.`,
    };
}
