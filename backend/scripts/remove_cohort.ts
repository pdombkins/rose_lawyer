/**
 * remove_cohort.ts — end-of-term removal of a cohort's students (28 Dec 2026).
 *
 * For every member of the matching student groups it removes the person from
 * Rose and Kendry & Slate OS:
 *   1. their own data, via the Privacy & Data path (lib/privacyData.ts
 *      deleteAllData): chats, projects they own, tabular reviews, Library
 *      files (including the stored files in R2), playbooks, clauses,
 *      workflows, agent runs, verification reports, notifications, and the
 *      K&S time entries they recorded (performed_by = them; seeded rows are
 *      never touched);
 *   2. rows keyed by their EMAIL, which no cascade reaches: group
 *      memberships, invitations, workflow shares, and their address in
 *      projects.shared_with / tabular_reviews.shared_with;
 *   3. their sign-in account (auth.admin.deleteUser), which cascades their
 *      user_profiles row, K&S matter memberships and the rest.
 *
 * A member whose account was already deleted is still cleared: step 1 runs
 * against the id their membership row recorded (chats, for one, do not cascade
 * when an account is deleted), and steps 2 run on their email.
 *
 * Never touched: admins, anyone who created a student group (instructors),
 * and anyone who is also in a group that does not match (they are told about
 * it instead). The groups themselves are left in place, empty.
 *
 * HOW TO RUN — from the backend folder, so .env is found:
 *   cd ~/mike-OSS/backend
 *   npx tsx scripts/remove_cohort.ts --groups="LAWS3850 T3 2026"
 *       dry run: lists exactly who and what would be removed, changes nothing
 *   npx tsx scripts/remove_cohort.ts --groups="LAWS3850 T3 2026" --confirm
 *       does it
 *
 * There is no undo. Run the dry run first and read it.
 *
 * CommonJS package: no top-level await.
 */

import "dotenv/config";
import { createServerSupabase } from "../src/lib/supabase";
import { deleteAllData, isInstructorAccount } from "../src/lib/privacyData";

const ACTOR = "a3e483e5-0e15-4eec-9bac-a41e364a7e30"; // pdombkins@gmail.com — recorded as who did it

const arg = (name: string) => (process.argv.find((a) => a.startsWith(`--${name}=`)) || "").slice(name.length + 3);
const PREFIX = arg("groups").trim();
const CONFIRM = process.argv.includes("--confirm");

type Db = ReturnType<typeof createServerSupabase>;
type Person = { email: string; userId: string | null; hasAccount: boolean; groups: string[] };

async function allAuthUsers(db: Db): Promise<Map<string, string>> {
  const byEmail = new Map<string, string>();
  for (let page = 1; page < 100; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(`listUsers: ${error.message}`);
    for (const u of data.users) if (u.email) byEmail.set(u.email.toLowerCase(), u.id);
    if (data.users.length < 1000) break;
  }
  return byEmail;
}

async function dropFromSharedWith(db: Db, table: "projects" | "tabular_reviews", email: string): Promise<number> {
  const { data, error } = await db.from(table).select("id, shared_with").contains("shared_with", JSON.stringify([email]));
  if (error) throw new Error(`${table}.shared_with lookup: ${error.message}`);
  let n = 0;
  for (const row of (data || []) as { id: string; shared_with: string[] }[]) {
    const next = (row.shared_with || []).filter((e) => e.toLowerCase() !== email);
    const { error: e2 } = await db.from(table).update({ shared_with: next }).eq("id", row.id);
    if (e2) throw new Error(`${table}.shared_with update: ${e2.message}`);
    n++;
  }
  return n;
}

async function main(): Promise<void> {
  if (!PREFIX) throw new Error('Pass --groups="<group name prefix>", e.g. --groups="LAWS3850 T3 2026"');
  for (const k of ["SUPABASE_URL", "SUPABASE_SECRET_KEY", "R2_ENDPOINT_URL", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET_NAME"])
    if (!process.env[k]) throw new Error(`Missing ${k}. Run this from ~/mike-OSS/backend so .env is read.`);
  const db = createServerSupabase();

  const { data: groups, error: gErr } = await db.from("user_groups").select("id, name").ilike("name", `${PREFIX}%`).order("name");
  if (gErr) throw new Error(`user_groups: ${gErr.message}`);
  if (!groups?.length) throw new Error(`No groups start with "${PREFIX}".`);
  const groupIds = groups.map((g) => g.id as string);
  const groupName = new Map(groups.map((g) => [g.id as string, g.name as string]));
  console.log(`${CONFIRM ? "REMOVING" : "DRY RUN — nothing will change"}\nGroups (${groups.length}): ${groups.map((g) => g.name).join(" · ")}\n`);

  const { data: members, error: mErr } = await db.from("user_group_members").select("group_id, email, user_id").in("group_id", groupIds);
  if (mErr) throw new Error(`user_group_members: ${mErr.message}`);
  const { data: otherMembers } = await db.from("user_group_members").select("group_id, email").not("group_id", "in", `(${groupIds.join(",")})`);
  const inOtherGroup = new Set(((otherMembers || []) as { email: string }[]).map((m) => (m.email || "").toLowerCase()));

  const authByEmail = await allAuthUsers(db);
  const people = new Map<string, Person>();
  for (const m of (members || []) as { group_id: string; email: string | null; user_id: string | null }[]) {
    const email = (m.email || "").toLowerCase().trim();
    if (!email) continue;
    const live = authByEmail.get(email) || null;
    const p = people.get(email) || { email, userId: live || m.user_id || null, hasAccount: !!live, groups: [] };
    p.groups.push(groupName.get(m.group_id) || m.group_id);
    people.set(email, p);
  }

  const { data: admins } = await db.from("user_profiles").select("user_id").eq("is_admin", true);
  const adminIds = new Set(((admins || []) as { user_id: string }[]).map((a) => a.user_id));

  const remove: Person[] = [];
  const skip: { p: Person; why: string }[] = [];
  for (const p of [...people.values()].sort((a, b) => a.email.localeCompare(b.email))) {
    if (p.hasAccount && p.userId && adminIds.has(p.userId)) skip.push({ p, why: "admin" });
    else if (p.userId && (await isInstructorAccount(db, p.userId))) skip.push({ p, why: "instructor (created a group)" });
    else if (inOtherGroup.has(p.email)) skip.push({ p, why: "also in another group — remove them from that group first" });
    else remove.push(p);
  }

  for (const p of remove) {
    console.log(`  ${CONFIRM ? "−" : "would remove"} ${p.email}  ${p.hasAccount ? "(has an account)" : p.userId ? "(account already deleted — clearing what it left)" : "(invited, never registered)"}  [${p.groups.join(", ")}]`);
  }
  for (const s of skip) console.log(`  SKIP ${s.p.email} — ${s.why}`);
  console.log(`\n${remove.length} to remove, ${skip.length} skipped.`);

  if (!CONFIRM) {
    console.log(`\nNothing changed. Re-run with --confirm to remove them.`);
    return;
  }

  let done = 0;
  const failures: string[] = [];
  for (const p of remove) {
    try {
      let data: Record<string, number> = {};
      if (p.userId) data = await deleteAllData(db, p.userId);
      const shared = (await dropFromSharedWith(db, "projects", p.email)) + (await dropFromSharedWith(db, "tabular_reviews", p.email));
      await db.from("workflow_shares").delete().ilike("shared_with_email", p.email);
      await db.from("invitations").delete().ilike("email", p.email);
      await db.from("user_group_members").delete().ilike("email", p.email);
      if (p.userId) await db.from("user_group_members").delete().eq("user_id", p.userId);
      if (p.hasAccount && p.userId) {
        const { error } = await db.auth.admin.deleteUser(p.userId);
        if (error) throw new Error(`deleteUser: ${error.message}`);
      }
      await db.from("audit_events").insert({
        actor_id: ACTOR,
        event_type: "account_change",
        detail: { action: "remove_cohort_member", groups: p.groups, target_user_id: p.userId, data_deleted: data, shares_removed: shared },
      });
      done++;
      console.log(`  ✓ ${p.email}`);
    } catch (e) {
      failures.push(`${p.email}: ${e instanceof Error ? e.message : String(e)}`);
      console.log(`  ✗ ${p.email}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  console.log(`\nRemoved ${done} of ${remove.length}.${failures.length ? `\nFailed:\n  ${failures.join("\n  ")}` : ""}`);
  if (failures.length === 0) console.log(`The groups themselves are still there, now empty: ${groups.map((g) => g.name).join(", ")}.`);
  else console.log(`Nothing has been undone. Fix the cause and re-run: anything already removed is skipped.`);
}

main().catch((e) => {
  console.error("\nFailed:", e instanceof Error ? e.message : e);
  process.exit(1);
});
