/**
 * /scorecard — gamified group scorecard + semester leaderboard (Ostrel case).
 *
 * Admin (instructor) routes: rubric, grid, recompute telemetry, AI-grade evidence,
 * manual override, leaderboard. Group-member routes: see the week's upload slots
 * and submit evidence (diagram photo or discussion transcript).
 */
import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { createServerSupabase } from "../lib/supabase";
import { singleFileUpload } from "../lib/upload";
import { uploadFile } from "../lib/storage";
import { listUserGroupIds } from "../lib/groupAccess";
import {
  recomputeAuto,
  gradeEvidence,
  gradeWeek,
  scorecardGrid,
  leaderboard,
  groupsForCase,
} from "../lib/scorecard";

export const scorecardRouter = Router();
scorecardRouter.use(requireAuth);

type Db = ReturnType<typeof createServerSupabase>;

async function isAdmin(db: Db, userId: string): Promise<boolean> {
  const { data } = await db
    .from("user_profiles")
    .select("is_admin")
    .eq("user_id", userId)
    .maybeSingle();
  return !!(data as { is_admin?: boolean } | null)?.is_admin;
}

function caseOf(req: any): string {
  const c = String(req.query.case ?? req.body?.case_id ?? "ostrel").trim();
  return c || "ostrel";
}

// ---------------------------------------------------------------- admin reads

scorecardRouter.get("/weeks", async (req, res) => {
  const db = createServerSupabase();
  const userId = res.locals.userId as string;
  if (!(await isAdmin(db, userId))) return void res.status(403).json({ detail: "Admin access required" });
  const { data } = await db
    .from("scorecard_weeks")
    .select("week,label,starts_on,ends_on")
    .eq("case_id", caseOf(req))
    .order("week");
  res.json({ weeks: data ?? [] });
});

scorecardRouter.get("/activities", async (req, res) => {
  const db = createServerSupabase();
  const userId = res.locals.userId as string;
  if (!(await isAdmin(db, userId))) return void res.status(403).json({ detail: "Admin access required" });
  const q = db.from("scorecard_activities").select("*").eq("case_id", caseOf(req)).order("week").order("sort");
  if (req.query.week) q.eq("week", Number(req.query.week));
  const { data } = await q;
  res.json({ activities: data ?? [] });
});

scorecardRouter.put("/activities/:id", async (req, res) => {
  const db = createServerSupabase();
  const userId = res.locals.userId as string;
  if (!(await isAdmin(db, userId))) return void res.status(403).json({ detail: "Admin access required" });
  const patch: Record<string, unknown> = {};
  for (const k of ["label", "criteria", "detect_type", "detect_ref", "points_attempt", "points_standard", "points_bonus", "sort", "active"]) {
    if (k in req.body) patch[k] = req.body[k];
  }
  patch.updated_at = new Date().toISOString();
  const { data, error } = await db.from("scorecard_activities").update(patch).eq("id", req.params.id).select().maybeSingle();
  if (error) return void res.status(400).json({ detail: error.message });
  res.json({ activity: data });
});

scorecardRouter.get("/grid", async (req, res) => {
  const db = createServerSupabase();
  const userId = res.locals.userId as string;
  if (!(await isAdmin(db, userId))) return void res.status(403).json({ detail: "Admin access required" });
  const week = Number(req.query.week);
  if (!week) return void res.status(400).json({ detail: "week is required" });
  res.json(await scorecardGrid(db, caseOf(req), week));
});

scorecardRouter.get("/leaderboard", async (req, res) => {
  const db = createServerSupabase();
  const userId = res.locals.userId as string;
  if (!(await isAdmin(db, userId))) return void res.status(403).json({ detail: "Admin access required" });
  res.json(await leaderboard(db, caseOf(req)));
});

scorecardRouter.get("/evidence", async (req, res) => {
  const db = createServerSupabase();
  const userId = res.locals.userId as string;
  if (!(await isAdmin(db, userId))) return void res.status(403).json({ detail: "Admin access required" });
  const q = db
    .from("scorecard_evidence")
    .select("*")
    .eq("case_id", caseOf(req))
    .order("created_at", { ascending: false });
  if (req.query.week) q.eq("week", Number(req.query.week));
  if (req.query.group_id) q.eq("group_id", String(req.query.group_id));
  if (req.query.activity_key) q.eq("activity_key", String(req.query.activity_key));
  const { data } = await q;
  res.json({ evidence: data ?? [] });
});

// --------------------------------------------------------------- admin writes

scorecardRouter.post("/recompute", async (req, res) => {
  const db = createServerSupabase();
  const userId = res.locals.userId as string;
  if (!(await isAdmin(db, userId))) return void res.status(403).json({ detail: "Admin access required" });
  const week = req.query.week ? Number(req.query.week) : undefined;
  const n = await recomputeAuto(db, caseOf(req), week);
  res.json({ ok: true, cells: n });
});

scorecardRouter.post("/grade", async (req, res) => {
  const db = createServerSupabase();
  const userId = res.locals.userId as string;
  if (!(await isAdmin(db, userId))) return void res.status(403).json({ detail: "Admin access required" });
  const caseId = caseOf(req);
  const week = Number(req.body.week);
  if (!week) return void res.status(400).json({ detail: "week is required" });
  try {
    if (req.body.group_id && req.body.activity_key) {
      const r = await gradeEvidence(db, caseId, String(req.body.group_id), week, String(req.body.activity_key), userId);
      return void res.json({ ok: true, ...r });
    }
    const graded = await gradeWeek(db, caseId, week, userId);
    res.json({ ok: true, graded });
  } catch (e) {
    res.status(400).json({ detail: e instanceof Error ? e.message : "Grading failed" });
  }
});

scorecardRouter.put("/score", async (req, res) => {
  const db = createServerSupabase();
  const userId = res.locals.userId as string;
  if (!(await isAdmin(db, userId))) return void res.status(403).json({ detail: "Admin access required" });
  const { case_id = "ostrel", group_id, week, activity_key } = req.body ?? {};
  if (!group_id || !week || !activity_key)
    return void res.status(400).json({ detail: "group_id, week, activity_key are required" });
  const manual_points =
    req.body.manual_points === null || req.body.manual_points === undefined || req.body.manual_points === ""
      ? null
      : Number(req.body.manual_points);
  const { data, error } = await db
    .from("scorecard_scores")
    .upsert(
      {
        case_id,
        group_id,
        week: Number(week),
        activity_key,
        manual_points,
        manual_note: req.body.manual_note ?? null,
        updated_by: userId,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "case_id,group_id,week,activity_key" },
    )
    .select()
    .maybeSingle();
  if (error) return void res.status(400).json({ detail: error.message });
  res.json({ score: data });
});

// ----------------------------------------------------------- group-member side

async function groupAllowed(db: Db, userId: string, userEmail: string | undefined, groupId: string): Promise<boolean> {
  if (await isAdmin(db, userId)) return true;
  const ids = await listUserGroupIds(userId, userEmail, db);
  return ids.includes(groupId);
}

/** The evidence slots (upload-able activities) for a week, plus this group's evidence. */
scorecardRouter.get("/my-week", async (req, res) => {
  const db = createServerSupabase();
  const userId = res.locals.userId as string;
  const userEmail = res.locals.userEmail as string | undefined;
  const caseId = caseOf(req);
  const week = Number(req.query.week);
  if (!week) return void res.status(400).json({ detail: "week is required" });

  const admin = await isAdmin(db, userId);
  let groupId = String(req.query.group_id ?? "");
  if (!admin) {
    const groups = await groupsForCase(db, caseId);
    const mine = await listUserGroupIds(userId, userEmail, db);
    const g = groups.find((x) => mine.includes(x.id));
    if (!g) return void res.status(403).json({ detail: "You are not in a group for this case" });
    groupId = g.id;
  }
  if (!groupId) return void res.status(400).json({ detail: "group_id is required" });

  const { data: acts } = await db
    .from("scorecard_activities")
    .select("activity_key,label,detect_type,criteria,sort")
    .eq("case_id", caseId)
    .eq("week", week)
    .eq("active", true)
    .in("detect_type", ["evidence_photo", "evidence_transcript", "manual"])
    .order("sort");
  const { data: ev } = await db
    .from("scorecard_evidence")
    .select("id,activity_key,kind,file_name,transcript_text,created_at")
    .eq("case_id", caseId)
    .eq("group_id", groupId)
    .eq("week", week)
    .order("created_at");
  res.json({ case_id: caseId, week, group_id: groupId, activities: acts ?? [], evidence: ev ?? [] });
});

/** Upload a diagram photo (multipart) or a transcript/text (json) as evidence. */
scorecardRouter.post("/evidence", singleFileUpload("file"), async (req, res) => {
  const db = createServerSupabase();
  const userId = res.locals.userId as string;
  const userEmail = res.locals.userEmail as string | undefined;
  const caseId = String(req.body.case_id ?? "ostrel");
  const week = Number(req.body.week);
  const activityKey = String(req.body.activity_key ?? "");
  const groupId = String(req.body.group_id ?? "");
  if (!week || !activityKey || !groupId)
    return void res.status(400).json({ detail: "week, activity_key, group_id are required" });
  if (!(await groupAllowed(db, userId, userEmail, groupId)))
    return void res.status(403).json({ detail: "You are not in this group" });

  const file = (req as any).file as
    | { buffer: Buffer; originalname: string; mimetype: string; size: number }
    | undefined;
  const transcript = typeof req.body.transcript_text === "string" ? req.body.transcript_text.trim() : "";

  let row: Record<string, unknown>;
  if (file) {
    const safe = file.originalname.replace(/[^A-Za-z0-9._-]+/g, "_").slice(-60) || "upload";
    const key = `scorecard/${caseId}/${groupId}/w${week}/${activityKey}/${Date.now()}-${safe}`;
    await uploadFile(key, file.buffer as unknown as ArrayBuffer, file.mimetype || "image/jpeg");
    row = {
      case_id: caseId,
      group_id: groupId,
      week,
      activity_key: activityKey,
      kind: "photo",
      r2_key: key,
      file_name: file.originalname,
      mime: file.mimetype,
      bytes: file.size,
      uploaded_by: userId,
    };
  } else if (transcript) {
    row = {
      case_id: caseId,
      group_id: groupId,
      week,
      activity_key: activityKey,
      kind: req.body.kind === "text" ? "text" : "transcript",
      transcript_text: transcript,
      uploaded_by: userId,
    };
  } else {
    return void res.status(400).json({ detail: "Provide a file or transcript_text" });
  }

  const { data, error } = await db.from("scorecard_evidence").insert(row).select().maybeSingle();
  if (error) return void res.status(400).json({ detail: error.message });

  // uploading earns the base point immediately
  await db.from("scorecard_scores").upsert(
    {
      case_id: caseId,
      group_id: groupId,
      week,
      activity_key: activityKey,
      auto_attempt: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "case_id,group_id,week,activity_key" },
  );
  res.json({ evidence: data });
});

scorecardRouter.delete("/evidence/:id", async (req, res) => {
  const db = createServerSupabase();
  const userId = res.locals.userId as string;
  const userEmail = res.locals.userEmail as string | undefined;
  const { data: ev } = await db.from("scorecard_evidence").select("*").eq("id", req.params.id).maybeSingle();
  if (!ev) return void res.status(404).json({ detail: "Not found" });
  if (!(await groupAllowed(db, userId, userEmail, (ev as any).group_id)))
    return void res.status(403).json({ detail: "Not allowed" });
  await db.from("scorecard_evidence").delete().eq("id", req.params.id);
  res.json({ ok: true });
});
