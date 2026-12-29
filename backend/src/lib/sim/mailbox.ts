/**
 * Simulated email — mailboxes (28 Dec 2026).
 *
 * A student group has one mailbox per case study it plays. A group plays a
 * case when it is mapped to that case's K&S matter (ks.matter_groups), so the
 * mailbox appears as soon as the group is provisioned — nothing extra to set
 * up per cohort. Admins can open every group's mailbox.
 */

import { createServerSupabase } from "../supabase";
import { listUserGroupIds } from "../groupAccess";

type Db = ReturnType<typeof createServerSupabase>;

export type SimCase = {
  id: string;
  title: string;
  ks_matter_ids: string[];
  firm_domain: string;
  context: string;
};

export type Mailbox = {
  groupId: string;
  groupName: string;
  caseId: string;
  caseTitle: string;
  address: string;
  displayName: string;
  /** The K&S matter this mailbox belongs to, and the group's Rose project for it. */
  matterId: string;
  matterTitle: string;
  projectId: string | null;
};

/** "LAWS3850 T3 2026 - Group A" → "group-a". */
export function mailboxLocalPart(groupName: string): string {
  const m = groupName.match(/group\s+([a-z0-9]+)\s*$/i);
  if (m) return `group-${m[1].toLowerCase()}`;
  return (
    groupName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "group"
  );
}

export async function loadCases(db: Db): Promise<SimCase[]> {
  const { data } = await db.from("sim_cases").select("id, title, ks_matter_ids, firm_domain, context");
  return (data ?? []) as SimCase[];
}

async function isAdmin(db: Db, userId: string): Promise<boolean> {
  const { data } = await db.from("user_profiles").select("is_admin").eq("user_id", userId).maybeSingle();
  return (data as { is_admin?: boolean } | null)?.is_admin === true;
}

/** Every (group, case) pair in play, optionally restricted to some groups. */
async function mailboxesFor(db: Db, groupIds: string[] | null): Promise<Mailbox[]> {
  const cases = (await loadCases(db)).filter((c) => (c.ks_matter_ids ?? []).length > 0);
  if (cases.length === 0) return [];
  const matterToCase = new Map(cases.flatMap((c) => c.ks_matter_ids.map((m) => [m, c] as const)));
  let q = db.schema("ks").from("matter_groups").select("matter_id, group_id").in("matter_id", [...matterToCase.keys()]);
  if (groupIds) {
    if (groupIds.length === 0) return [];
    q = q.in("group_id", groupIds);
  }
  const { data: links } = await q;
  const pairs = (links ?? []) as { matter_id: string; group_id: string }[];
  if (pairs.length === 0) return [];
  const { data: groups } = await db
    .from("user_groups")
    .select("id, name")
    .in("id", [...new Set(pairs.map((p) => p.group_id))]);
  const nameById = new Map(((groups ?? []) as { id: string; name: string }[]).map((g) => [g.id, g.name]));
  const matterIdsInPlay = [...new Set(pairs.map((p) => p.matter_id))];
  const [{ data: matterRows }, { data: projectLinks }] = await Promise.all([
    db.schema("ks").from("matters").select("id, title").in("id", matterIdsInPlay),
    db.schema("ks").from("matter_projects").select("matter_id, project_id, group_id").in("matter_id", matterIdsInPlay),
  ]);
  const matterTitleById = new Map(((matterRows ?? []) as { id: string; title: string }[]).map((m) => [m.id, m.title]));
  const projLinks = (projectLinks ?? []) as { matter_id: string; project_id: string; group_id: string | null }[];
  // The group's own project for the matter, else the matter's shared one.
  const projectFor = (matterId: string, groupId: string) =>
    projLinks.find((l) => l.matter_id === matterId && l.group_id === groupId)?.project_id ??
    projLinks.find((l) => l.matter_id === matterId && !l.group_id)?.project_id ??
    null;
  return pairs
    .map((p) => {
      const c = matterToCase.get(p.matter_id)!;
      const groupName = nameById.get(p.group_id) ?? "Group";
      const local = mailboxLocalPart(groupName);
      const label = groupName.match(/group\s+[a-z0-9]+\s*$/i)?.[0] ?? groupName;
      return {
        groupId: p.group_id,
        groupName,
        caseId: c.id,
        caseTitle: c.title,
        address: `${local}@${c.firm_domain}`,
        displayName: `Kendry & Slate — ${label}`,
        matterId: p.matter_id,
        matterTitle: matterTitleById.get(p.matter_id) ?? c.title,
        projectId: projectFor(p.matter_id, p.group_id),
      };
    })
    .sort((a, b) => a.caseTitle.localeCompare(b.caseTitle) || a.groupName.localeCompare(b.groupName));
}

/** The mailboxes this user may open. */
export async function listMailboxes(
  db: Db,
  userId: string,
  userEmail: string | null | undefined,
): Promise<Mailbox[]> {
  if (await isAdmin(db, userId)) return mailboxesFor(db, null);
  return mailboxesFor(db, await listUserGroupIds(userId, userEmail, db));
}

export async function allMailboxesForCase(db: Db, caseId: string): Promise<Mailbox[]> {
  return (await mailboxesFor(db, null)).filter((m) => m.caseId === caseId);
}

/** The mailbox (group + case) if this user may open it, else null. */
export async function resolveMailbox(
  db: Db,
  userId: string,
  userEmail: string | null | undefined,
  groupId: string,
  caseId?: string | null,
): Promise<Mailbox | null> {
  const boxes = await listMailboxes(db, userId, userEmail);
  return boxes.find((b) => b.groupId === groupId && (!caseId || b.caseId === caseId)) ?? null;
}
