/**
 * Scorecard engine (Ostrel teaching case).
 *
 * Three scoring paths per activity, combined into `final_points` by the DB
 * (coalesce(manual_points, ai_points, auto_points)):
 *   - telemetry auto-score (workflow / tabular / verify / email / trap / engagement)
 *   - AI evaluation of uploaded evidence (diagrams via vision, transcripts/text)
 *   - instructor manual override
 */
import Anthropic from "@anthropic-ai/sdk";
import type { createServerSupabase } from "./supabase";
import { downloadFile } from "./storage";
import { calculateCostAud } from "./pricing";

type Db = ReturnType<typeof createServerSupabase>;

const GRADING_MODEL = process.env.SCORECARD_MODEL?.trim() || "claude-haiku-4-5";

const DONE = ["completed", "complete", "done", "finished", "succeeded"];
const VERIFIED = ["complete", "completed", "adjudicated"];

function addDayExclusive(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString();
}
function startIso(dateStr: string): string {
  return new Date(dateStr + "T00:00:00Z").toISOString();
}
function extractJson(s: string): string {
  const a = s.indexOf("{");
  const b = s.lastIndexOf("}");
  return a >= 0 && b > a ? s.slice(a, b + 1) : s;
}

export type GroupRef = { id: string; name: string };

export async function groupProjectIds(db: Db, caseId: string, groupId: string): Promise<string[]> {
  const { data } = await db
    .from("scorecard_project_case")
    .select("project_id")
    .eq("case_id", caseId)
    .eq("group_id", groupId);
  return ((data ?? []) as { project_id: string }[]).map((r) => r.project_id);
}

/** Teaching cohort groups mapped to this case (A–F; excludes the Demo group). */
export async function groupsForCase(db: Db, caseId: string): Promise<GroupRef[]> {
  const { data } = await db
    .from("scorecard_project_case")
    .select("group_id")
    .eq("case_id", caseId);
  const ids = Array.from(new Set(((data ?? []) as { group_id: string }[]).map((r) => r.group_id)));
  if (!ids.length) return [];
  const { data: gs } = await db.from("user_groups").select("id,name").in("id", ids);
  return ((gs ?? []) as GroupRef[])
    .filter((g) => /T1 2027/i.test(g.name))
    .sort((a, b) => a.name.localeCompare(b.name));
}

async function weekWindow(db: Db, caseId: string, week: number) {
  const { data } = await db
    .from("scorecard_weeks")
    .select("starts_on,ends_on")
    .eq("case_id", caseId)
    .eq("week", week)
    .maybeSingle();
  return (data ?? null) as { starts_on: string; ends_on: string } | null;
}

type Tiers = { attempt: boolean; standard: boolean; bonus: boolean };

async function computeAuto(
  db: Db,
  caseId: string,
  groupId: string,
  projectIds: string[],
  win: { starts_on: string; ends_on: string },
  act: any,
): Promise<Tiers> {
  const lo = startIso(win.starts_on);
  const hi = addDayExclusive(win.ends_on);
  const needsProject = ["workflow", "tabular", "verify", "engagement"].includes(act.detect_type);
  if (needsProject && projectIds.length === 0) return { attempt: false, standard: false, bonus: false };

  switch (act.detect_type) {
    case "workflow": {
      const { data } = await db
        .from("agent_runs")
        .select("status")
        .in("project_id", projectIds)
        .gte("created_at", lo)
        .lt("created_at", hi);
      const runs = (data ?? []) as { status: string | null }[];
      return {
        attempt: runs.length > 0,
        standard: runs.some((r) => DONE.includes((r.status ?? "").toLowerCase())),
        bonus: false,
      };
    }
    case "tabular": {
      const { data } = await db
        .from("tabular_reviews")
        .select("run_status")
        .in("project_id", projectIds)
        .gte("created_at", lo)
        .lt("created_at", hi);
      const rs = (data ?? []) as { run_status: string | null }[];
      return {
        attempt: rs.length > 0,
        standard: rs.some((r) => DONE.includes((r.run_status ?? "").toLowerCase())),
        bonus: false,
      };
    }
    case "verify": {
      const { data } = await db
        .from("verification_reports")
        .select("status")
        .in("project_id", projectIds)
        .gte("created_at", lo)
        .lt("created_at", hi);
      const vs = (data ?? []) as { status: string | null }[];
      return {
        attempt: vs.length > 0,
        standard: vs.some((r) => VERIFIED.includes((r.status ?? "").toLowerCase())),
        bonus: false,
      };
    }
    case "email": {
      const { data } = await db
        .from("sim_messages")
        .select("id")
        .eq("case_id", caseId)
        .eq("group_id", groupId)
        .eq("week", act.week)
        .eq("direction", "out");
      const n = (data ?? []).length;
      return { attempt: n > 0, standard: n >= 2, bonus: false };
    }
    case "trap_avoided": {
      const { data } = await db
        .from("sim_breach_events")
        .select("id")
        .eq("case_id", caseId)
        .eq("group_id", groupId)
        .gte("created_at", lo)
        .lt("created_at", hi);
      const breached = (data ?? []).length > 0;
      // avoided → attempt + bonus; breached → zero
      return { attempt: !breached, standard: false, bonus: !breached };
    }
    case "engagement": {
      const { data } = await db
        .from("query_costs")
        .select("id")
        .in("project_id", projectIds)
        .gte("created_at", lo)
        .lt("created_at", hi);
      return { attempt: (data ?? []).length > 0, standard: false, bonus: false };
    }
    case "evidence_photo":
    case "evidence_transcript": {
      const { data } = await db
        .from("scorecard_evidence")
        .select("id")
        .eq("case_id", caseId)
        .eq("group_id", groupId)
        .eq("week", act.week)
        .eq("activity_key", act.activity_key);
      // uploading earns the attempt point; AI / instructor add the rest
      return { attempt: (data ?? []).length > 0, standard: false, bonus: false };
    }
    default:
      return { attempt: false, standard: false, bonus: false }; // manual
  }
}

/** Recompute telemetry auto-scores for a case (optionally one week). */
export async function recomputeAuto(db: Db, caseId: string, week?: number): Promise<number> {
  const groups = await groupsForCase(db, caseId);
  let weeks: number[];
  if (week) weeks = [week];
  else {
    const { data } = await db.from("scorecard_weeks").select("week").eq("case_id", caseId);
    weeks = ((data ?? []) as { week: number }[]).map((r) => r.week);
  }
  let n = 0;
  for (const w of weeks) {
    const win = await weekWindow(db, caseId, w);
    if (!win) continue;
    const { data: acts } = await db
      .from("scorecard_activities")
      .select("*")
      .eq("case_id", caseId)
      .eq("week", w)
      .eq("active", true);
    for (const g of groups) {
      const projectIds = await groupProjectIds(db, caseId, g.id);
      for (const act of (acts ?? []) as any[]) {
        const t = await computeAuto(db, caseId, g.id, projectIds, win, act);
        const auto_points =
          (t.attempt ? act.points_attempt : 0) +
          (t.standard ? act.points_standard : 0) +
          (t.bonus ? act.points_bonus : 0);
        await db.from("scorecard_scores").upsert(
          {
            case_id: caseId,
            group_id: g.id,
            week: w,
            activity_key: act.activity_key,
            auto_attempt: t.attempt,
            auto_standard: t.standard,
            auto_bonus: t.bonus,
            auto_points,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "case_id,group_id,week,activity_key" },
        );
        n++;
      }
    }
  }
  return n;
}

/** AI-grade a group's uploaded evidence for one activity against its criteria. */
export async function gradeEvidence(
  db: Db,
  caseId: string,
  groupId: string,
  week: number,
  activityKey: string,
  instructorId: string,
): Promise<{ points: number; reasoning: string; model: string }> {
  const { data: act } = await db
    .from("scorecard_activities")
    .select("*")
    .eq("case_id", caseId)
    .eq("week", week)
    .eq("activity_key", activityKey)
    .maybeSingle();
  if (!act) throw new Error("Activity not found");
  const max = (act.points_attempt ?? 0) + (act.points_standard ?? 0) + (act.points_bonus ?? 0);

  const { data: ev } = await db
    .from("scorecard_evidence")
    .select("*")
    .eq("case_id", caseId)
    .eq("group_id", groupId)
    .eq("week", week)
    .eq("activity_key", activityKey)
    .order("created_at");
  const evidence = (ev ?? []) as any[];
  if (!evidence.length) throw new Error("No evidence uploaded for this activity");

  const texts: string[] = [];
  const images: { media_type: string; data: string }[] = [];
  for (const e of evidence) {
    if (e.transcript_text) texts.push(String(e.transcript_text));
    if (e.kind === "photo" && e.r2_key) {
      const buf = await downloadFile(e.r2_key);
      if (buf) images.push({ media_type: e.mime || "image/jpeg", data: Buffer.from(buf).toString("base64") });
    }
  }

  const sys =
    "You are an experienced law-school tutor grading a student group's work on a legal practice-management activity. " +
    "Grade ONLY against the stated criteria — reward evidence of the specific thinking asked for, not length or polish. " +
    `Respond with STRICT JSON and nothing else: {"points": <integer 0..${max}>, "reasoning": "2-4 sentences naming what the evidence did and did not show"}.`;
  const blocks: any[] = [
    {
      type: "text",
      text: `Activity: ${act.label}\nWhat to assess: ${act.criteria || act.label}\nMaximum points: ${max}\n\nThe group's evidence follows.`,
    },
  ];
  for (const t of texts) blocks.push({ type: "text", text: `--- transcript / written evidence ---\n${t.slice(0, 12000)}` });
  for (const img of images)
    blocks.push({ type: "image", source: { type: "base64", media_type: img.media_type, data: img.data } });
  if (images.length) blocks.push({ type: "text", text: "(The image(s) above are the group's uploaded diagram or handwritten work.)" });

  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const resp = await anthropic.messages.create({
    model: GRADING_MODEL,
    max_tokens: 500,
    system: sys,
    messages: [{ role: "user", content: blocks }],
  });
  const txt = (resp.content as any[])
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("");

  let points = 0;
  let reasoning = "";
  try {
    const j = JSON.parse(extractJson(txt));
    points = Math.max(0, Math.min(max, Math.round(Number(j.points) || 0)));
    reasoning = String(j.reasoning ?? "").slice(0, 2000);
  } catch {
    points = 0;
    reasoning = "Could not parse AI grade. Raw: " + txt.slice(0, 300);
  }

  try {
    const cost = await calculateCostAud(
      GRADING_MODEL,
      resp.usage?.input_tokens ?? 0,
      resp.usage?.output_tokens ?? 0,
    );
    const projectIds = await groupProjectIds(db, caseId, groupId);
    await db.from("query_costs").insert({
      user_id: instructorId,
      project_id: projectIds[0] ?? null,
      model: cost.model,
      input_tokens: cost.inputTokens,
      output_tokens: cost.outputTokens,
      cost_usd: cost.costUsd,
      cost_aud: cost.costAud,
      aud_rate: cost.audRate,
      source: "scorecard_ai",
    });
  } catch {
    /* cost logging is best-effort */
  }

  await db.from("scorecard_scores").upsert(
    {
      case_id: caseId,
      group_id: groupId,
      week,
      activity_key: activityKey,
      ai_points: points,
      ai_reasoning: reasoning,
      ai_model: GRADING_MODEL,
      ai_evaluated_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "case_id,group_id,week,activity_key" },
  );
  return { points, reasoning, model: GRADING_MODEL };
}

/** Grade every gradable (evidence-backed) cell for a week. */
export async function gradeWeek(db: Db, caseId: string, week: number, instructorId: string): Promise<number> {
  const groups = await groupsForCase(db, caseId);
  const { data: acts } = await db
    .from("scorecard_activities")
    .select("activity_key,detect_type")
    .eq("case_id", caseId)
    .eq("week", week)
    .eq("active", true)
    .in("detect_type", ["evidence_photo", "evidence_transcript", "manual"]);
  let graded = 0;
  for (const g of groups) {
    for (const act of (acts ?? []) as any[]) {
      try {
        await gradeEvidence(db, caseId, g.id, week, act.activity_key, instructorId);
        graded++;
      } catch {
        /* no evidence for this cell — skip */
      }
    }
  }
  return graded;
}

export async function scorecardGrid(db: Db, caseId: string, week: number) {
  const groups = await groupsForCase(db, caseId);
  const { data: acts } = await db
    .from("scorecard_activities")
    .select("*")
    .eq("case_id", caseId)
    .eq("week", week)
    .eq("active", true)
    .order("sort");
  const { data: scores } = await db
    .from("scorecard_scores")
    .select("*")
    .eq("case_id", caseId)
    .eq("week", week);
  const { data: evid } = await db
    .from("scorecard_evidence")
    .select("id,group_id,activity_key,kind,file_name,created_at")
    .eq("case_id", caseId)
    .eq("week", week);
  const scoreMap = new Map<string, any>();
  for (const s of (scores ?? []) as any[]) scoreMap.set(`${s.group_id}|${s.activity_key}`, s);
  const evMap = new Map<string, any[]>();
  for (const e of (evid ?? []) as any[]) {
    const k = `${e.group_id}|${e.activity_key}`;
    (evMap.get(k) ?? evMap.set(k, []).get(k)!).push(e);
  }
  const activities = ((acts ?? []) as any[]).map((a) => ({
    key: a.activity_key,
    label: a.label,
    detect_type: a.detect_type,
    criteria: a.criteria,
    max: (a.points_attempt ?? 0) + (a.points_standard ?? 0) + (a.points_bonus ?? 0),
    points: { attempt: a.points_attempt, standard: a.points_standard, bonus: a.points_bonus },
  }));
  const cells = groups.map((g) => ({
    group: g,
    total: ((scores ?? []) as any[])
      .filter((s) => s.group_id === g.id)
      .reduce((sum, s) => sum + (s.final_points ?? 0), 0),
    activities: activities.map((a) => {
      const s = scoreMap.get(`${g.id}|${a.key}`);
      return {
        key: a.key,
        auto_points: s?.auto_points ?? 0,
        ai_points: s?.ai_points ?? null,
        ai_reasoning: s?.ai_reasoning ?? null,
        manual_points: s?.manual_points ?? null,
        manual_note: s?.manual_note ?? null,
        final_points: s?.final_points ?? 0,
        evidence: evMap.get(`${g.id}|${a.key}`) ?? [],
      };
    }),
  }));
  const maxPerGroup = activities.reduce((s, a) => s + a.max, 0);
  return { case_id: caseId, week, activities, groups: cells, maxPerGroup };
}

export async function leaderboard(db: Db, caseId: string) {
  const groups = await groupsForCase(db, caseId);
  const { data: scores } = await db
    .from("scorecard_scores")
    .select("group_id,week,final_points")
    .eq("case_id", caseId);
  const { data: acts } = await db
    .from("scorecard_activities")
    .select("week,points_attempt,points_standard,points_bonus")
    .eq("case_id", caseId)
    .eq("active", true);
  const weeks = Array.from(new Set(((acts ?? []) as any[]).map((a) => a.week))).sort((a, b) => a - b);
  const maxTotal = ((acts ?? []) as any[]).reduce(
    (s, a) => s + (a.points_attempt ?? 0) + (a.points_standard ?? 0) + (a.points_bonus ?? 0),
    0,
  );
  const rows = groups
    .map((g) => {
      const byWeek: Record<number, number> = {};
      let total = 0;
      for (const s of (scores ?? []) as any[]) {
        if (s.group_id !== g.id) continue;
        byWeek[s.week] = (byWeek[s.week] ?? 0) + (s.final_points ?? 0);
        total += s.final_points ?? 0;
      }
      return { group: g, total, byWeek };
    })
    .sort((a, b) => b.total - a.total);
  return { case_id: caseId, weeks, maxTotal, rows };
}
