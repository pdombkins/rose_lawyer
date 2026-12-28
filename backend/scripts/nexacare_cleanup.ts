/**
 * nexacare_cleanup.ts — remove test debris from the NexaCare K&S matter
 * before the T1 2027 class (28 Dec 2026). Approved by Peter, 28 Dec 2026.
 *
 * Removes:
 *   - the time entries created on 13 Oct 2026 by test edits (no student
 *     recorded any of them; ~581.5 h, mostly phantom hours on Lily Chen);
 *   - the test task "Whitegum lease review" (created 2 Aug 2026) and its
 *     assignment and time;
 * and resets "Review instructions" from a 900-hour test estimate to 8.
 * Afterwards the matter is back to 49 tasks, 650 h planned, 40 h recorded.
 *
 *   cd ~/mike-OSS/backend
 *   npx tsx scripts/nexacare_cleanup.ts            dry run
 *   npx tsx scripts/nexacare_cleanup.ts --confirm  does it
 */

import "dotenv/config";
import { createServerSupabase } from "../src/lib/supabase";

const MATTER = "750e8400-e29b-41d4-a716-446655440001";
const CONFIRM = process.argv.includes("--confirm");

async function main(): Promise<void> {
  const ks = createServerSupabase().schema("ks");
  const must = <T>(r: { data: T; error: { message: string } | null }, ctx: string): T => {
    if (r.error) throw new Error(`${ctx}: ${r.error.message}`);
    return r.data;
  };

  const junk = must(
    await ks.from("time_entries").select("id, hours, performed_by").eq("matter_id", MATTER).gte("created_at", "2026-10-13T00:00:00Z").lt("created_at", "2026-10-14T00:00:00Z"),
    "time entries",
  ) as { id: string; hours: number; performed_by: string | null }[];
  if (junk.some((e) => e.performed_by)) throw new Error("A 13 Oct entry was recorded by a student. Stopping — check it by hand.");
  const task = must(await ks.from("tasks").select("id").eq("matter_id", MATTER).eq("title", "Whitegum lease review"), "test task") as { id: string }[];
  const est = must(await ks.from("tasks").select("id, estimated_total_hours").eq("matter_id", MATTER).eq("title", "Review instructions"), "estimate") as { id: string; estimated_total_hours: number }[];

  console.log(`${CONFIRM ? "CLEANING" : "DRY RUN — nothing will change"}
  ${junk.length} test time entries from 13 Oct 2026 (${junk.reduce((s, e) => s + Number(e.hours), 0).toFixed(2)} h)
  ${task.length} test task "Whitegum lease review"
  "Review instructions" estimate: ${est.map((e) => e.estimated_total_hours).join(", ")} h → 8 h`);
  if (!CONFIRM) {
    console.log("\nRe-run with --confirm to make these changes.");
    return;
  }

  const ids = junk.map((e) => e.id);
  for (let i = 0; i < ids.length; i += 200) must(await ks.from("time_entries").delete().in("id", ids.slice(i, i + 200)), "delete entries");
  for (const t of task) {
    must(await ks.from("time_entries").delete().eq("task_id", t.id), "delete task time");
    must(await ks.from("task_assignments").delete().eq("task_id", t.id), "delete assignment");
    must(await ks.from("tasks").delete().eq("id", t.id), "delete task");
  }
  for (const e of est) {
    must(await ks.from("task_assignments").update({ estimated_hours: 8 }).eq("task_id", e.id).eq("estimated_hours", 900), "reset assignment estimate");
    must(await ks.from("tasks").update({ estimated_total_hours: 8 }).eq("id", e.id).eq("estimated_total_hours", 900), "reset task estimate");
  }

  const tasks = must(await ks.from("tasks").select("id").eq("matter_id", MATTER), "count") as unknown[];
  const time = must(await ks.from("time_entries").select("hours").eq("matter_id", MATTER), "time") as { hours: number }[];
  console.log(`\nDone. NexaCare now has ${tasks.length} tasks and ${time.reduce((s, r) => s + Number(r.hours), 0).toFixed(1)} h recorded.`);
}

main().catch((e) => {
  console.error("\nFailed:", e instanceof Error ? e.message : e);
  process.exit(1);
});
