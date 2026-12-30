/**
 * /case — live, group-aware data for the teaching case pages (Ostrel).
 *
 * GET /case/ostrel/plan — resolves the viewer's accessible Ostrel K&S matter
 * and their group's Rose project, and returns the matter's live tasks so the
 * Planning view reflects the group's real state (status, dates, owner).
 */
import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { createServerSupabase } from "../lib/supabase";
import { accessibleMatterIds, ksListTasks } from "../lib/ks";
import { listUserGroupIds } from "../lib/groupAccess";

export const caseViewRouter = Router();
caseViewRouter.use(requireAuth);

// Ostrel K&S matters: cohort shared matter + the academic-preview matter.
const OSTREL_MATTERS = [
  "af000000-0000-4000-8000-000000000001",
  "af100000-0000-4000-8000-000000000001",
];

caseViewRouter.get("/ostrel/plan", async (req, res) => {
  const userId = res.locals.userId as string;
  const userEmail = res.locals.userEmail as string | undefined;
  const db = createServerSupabase();

  // the group's Ostrel Rose project (for a deep-link into Rose)
  let projectId: string | null = null;
  let groupId: string | null = null;
  try {
    const groups = await listUserGroupIds(userId, userEmail, db);
    if (groups.length) {
      const { data } = await db
        .from("scorecard_project_case")
        .select("project_id,group_id")
        .eq("case_id", "ostrel")
        .in("group_id", groups)
        .limit(1);
      const row = (data ?? [])[0] as { project_id: string; group_id: string } | undefined;
      if (row) {
        projectId = row.project_id;
        groupId = row.group_id;
      }
    }
  } catch {
    /* non-fatal */
  }

  // the accessible Ostrel matter + its live tasks
  let matterId: string | null = null;
  let tasks: Awaited<ReturnType<typeof ksListTasks>> = [];
  try {
    const access = await accessibleMatterIds(userId);
    matterId = OSTREL_MATTERS.find((m) => access.matterIds.includes(m)) ?? null;
    if (matterId) tasks = await ksListTasks(userId, { matter_id: matterId });
  } catch {
    /* viewer has no matter access yet — return the static plan only */
  }

  res.json({
    matter_id: matterId,
    matter_link: matterId ? `/workspace/dashboard/matter/${matterId}` : null,
    project_id: projectId,
    project_link: projectId ? `/projects/${projectId}` : null,
    group_id: groupId,
    tasks,
  });
});
