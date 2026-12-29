/**
 * Simulated email — delivery engine (28 Dec 2026).
 *
 * - commenceWeek: an admin starts a week; that week's 'commence' scripts are
 *   queued for every group playing the case (each once — a unique index on
 *   (group_id, script_key) makes re-commencing harmless).
 * - deliverDue: run every minute; delivers queued messages whose time has
 *   come (unless their week is paused), then queues any 'after_key' scripts.
 * - onGroupSent: a group emailed one or more personas. A scripted
 *   'after_reply' answer wins; any other persona addressed in To answers in
 *   character via the AI responder, after a short, human-looking delay.
 * Nothing leaves Rose: these are rows, not emails.
 */

import { createServerSupabase } from "../supabase";
import { escapeHtml } from "../email";
import { notify } from "../notifications";
import { allMailboxesForCase, type Mailbox } from "./mailbox";
import { generatePersonaReply } from "./responder";

type Db = ReturnType<typeof createServerSupabase>;

export type Persona = {
  id: string;
  case_id: string;
  slug: string;
  name: string;
  title: string;
  organisation: string;
  email: string;
  side: string;
  brief: string;
  signature: string;
  ai_replies: boolean;
  hidden: boolean;
  trap: boolean;
};

export type ScriptRow = {
  id: string;
  case_id: string;
  week: number;
  key: string;
  persona_id: string;
  cc_persona_ids: string[];
  subject: string;
  body_html: string;
  trigger: "commence" | "after_reply" | "after_key";
  after_key: string | null;
  delay_minutes: number;
  attachments: unknown;
  sort: number;
};

export type Addr = { name: string; email: string };

export function textToHtml(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .trim()
    .split(/\n{2,}/)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

export function htmlToText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function loadPersonas(db: Db, caseId: string): Promise<Persona[]> {
  const { data } = await db.from("sim_personas").select("*").eq("case_id", caseId).order("name");
  return (data ?? []) as Persona[];
}

function personaAddr(p: Persona): Addr {
  return { name: p.name, email: p.email };
}

function fill(text: string, box: Mailbox): string {
  const label = box.groupName.match(/group\s+[a-z0-9]+\s*$/i)?.[0] ?? box.groupName;
  return text
    .replace(/\{\{\s*group_label\s*\}\}/g, escapeHtml(label))
    .replace(/\{\{\s*group_name\s*\}\}/g, escapeHtml(box.groupName))
    .replace(/\{\{\s*group_address\s*\}\}/g, escapeHtml(box.address));
}

function withSignature(bodyHtml: string, p: Persona): string {
  if (!p.signature.trim()) return bodyHtml;
  return `${bodyHtml}<p class="sim-signature">${escapeHtml(p.signature).replace(/\n/g, "<br>")}</p>`;
}

async function threadForScript(db: Db, box: Mailbox, script: ScriptRow): Promise<{ id: string; subject: string }> {
  // A follow-up continues the thread of the script it follows.
  if (script.after_key) {
    const { data } = await db
      .from("sim_threads")
      .select("id, subject")
      .eq("group_id", box.groupId)
      .eq("case_id", box.caseId)
      .eq("script_key", script.after_key)
      .maybeSingle();
    if (data) return data as { id: string; subject: string };
  }
  const { data: created, error } = await db
    .from("sim_threads")
    .insert({
      case_id: box.caseId,
      group_id: box.groupId,
      subject: script.subject,
      script_key: script.key,
      week: script.week,
    })
    .select("id, subject")
    .single();
  if (error) throw error;
  return created as { id: string; subject: string };
}

/** Queue one script for one group, once. Returns true if newly queued. */
export async function enqueueScript(
  db: Db,
  script: ScriptRow,
  box: Mailbox,
  personas: Map<string, Persona>,
  at: Date,
): Promise<boolean> {
  const { data: existing } = await db
    .from("sim_messages")
    .select("id")
    .eq("group_id", box.groupId)
    .eq("script_key", script.key)
    .maybeSingle();
  if (existing) return false;
  const from = personas.get(script.persona_id);
  if (!from) return false;
  const thread = await threadForScript(db, box, script);
  const cc = script.cc_persona_ids.map((id) => personas.get(id)).filter((p): p is Persona => !!p).map(personaAddr);
  const subject =
    script.after_key && thread.subject && !/^re:/i.test(script.subject) && script.subject === thread.subject
      ? `RE: ${thread.subject}`
      : script.subject;
  const { error } = await db.from("sim_messages").insert({
    thread_id: thread.id,
    case_id: box.caseId,
    group_id: box.groupId,
    week: script.week,
    direction: "in",
    persona_id: from.id,
    from_name: from.name,
    from_email: from.email,
    to_list: [{ name: box.displayName, email: box.address }],
    cc_list: cc,
    subject: fill(subject, box),
    body_html: withSignature(fill(script.body_html, box), from),
    attachments: script.attachments ?? [],
    status: "scheduled",
    scheduled_for: at.toISOString(),
    script_key: script.key,
  });
  // 23505 = another worker queued it first; that is fine.
  if (error && error.code !== "23505") throw error;
  return !error;
}

export async function commenceWeek(db: Db, caseId: string, week: number, adminId: string) {
  const { data: weekRow } = await db.from("sim_weeks").select("*").eq("case_id", caseId).eq("week", week).maybeSingle();
  if (!weekRow) throw new Error("No such simulation week");
  // One switch per week: the case's own weekly release (Library folders,
  // K&S tasks, time entries, task statuses) runs first, so emails that attach
  // this week's documents never arrive before the documents do. The release is
  // idempotent and forward-only, so re-commencing is harmless.
  const { data: caseRow } = await db.from("sim_cases").select("release_fn").eq("id", caseId).maybeSingle();
  const releaseFn = (caseRow as { release_fn: string | null } | null)?.release_fn ?? null;
  let release: Record<string, unknown> | null = null;
  if (releaseFn) {
    if (!/^[a-z_][a-z0-9_]*$/.test(releaseFn)) throw new Error("Invalid release function name");
    const { data, error } = await db.rpc(releaseFn, { p_week: week });
    if (error) throw new Error(`The week's release failed, so no emails were sent: ${error.message}`);
    release = (data as Record<string, unknown> | null) ?? {};
  }
  await db
    .from("sim_weeks")
    .update({
      commenced_at: (weekRow as { commenced_at: string | null }).commenced_at ?? new Date().toISOString(),
      commenced_by: (weekRow as { commenced_by: string | null }).commenced_by ?? adminId,
      paused: false,
    })
    .eq("case_id", caseId)
    .eq("week", week);
  const { data: scripts } = await db
    .from("sim_script")
    .select("*")
    .eq("case_id", caseId)
    .eq("week", week)
    .eq("trigger", "commence")
    .order("sort");
  const personas = new Map((await loadPersonas(db, caseId)).map((p) => [p.id, p]));
  const boxes = await allMailboxesForCase(db, caseId);
  let queued = 0;
  const now = Date.now();
  for (const box of boxes) {
    for (const s of (scripts ?? []) as ScriptRow[]) {
      if (await enqueueScript(db, s, box, personas, new Date(now + s.delay_minutes * 60_000))) queued++;
    }
  }
  return { groups: boxes.length, queued, release };
}

export async function pauseWeek(db: Db, caseId: string, week: number) {
  await db.from("sim_weeks").update({ paused: true }).eq("case_id", caseId).eq("week", week);
}

/** Removes everything a week produced (for re-running a week). */
export async function resetWeek(db: Db, caseId: string, week: number) {
  await db.from("sim_messages").delete().eq("case_id", caseId).eq("week", week);
  const { data: threads } = await db.from("sim_threads").select("id").eq("case_id", caseId).eq("week", week);
  for (const t of (threads ?? []) as { id: string }[]) {
    const { count } = await db.from("sim_messages").select("id", { count: "exact", head: true }).eq("thread_id", t.id);
    if (!count) await db.from("sim_threads").delete().eq("id", t.id);
  }
  await db
    .from("sim_weeks")
    .update({ commenced_at: null, commenced_by: null, paused: false })
    .eq("case_id", caseId)
    .eq("week", week);
}

async function groupMemberUserIds(db: Db, groupId: string): Promise<string[]> {
  const { data } = await db.from("user_group_members").select("user_id").eq("group_id", groupId);
  return [...new Set(((data ?? []) as { user_id: string | null }[]).map((r) => r.user_id).filter((v): v is string => !!v))];
}

let delivering = false;

/** Deliver whatever is due. Safe to call often. */
export async function deliverDue(db: Db = createServerSupabase()): Promise<number> {
  if (delivering) return 0;
  delivering = true;
  try {
    const { data: due } = await db
      .from("sim_messages")
      .select("id, thread_id, case_id, group_id, week, script_key, from_name, subject")
      .eq("status", "scheduled")
      .lte("scheduled_for", new Date().toISOString())
      .order("scheduled_for")
      .limit(300);
    const rows = (due ?? []) as {
      id: string; thread_id: string; case_id: string; group_id: string; week: number | null;
      script_key: string | null; from_name: string; subject: string;
    }[];
    if (rows.length === 0) return 0;
    const { data: weeks } = await db.from("sim_weeks").select("case_id, week, paused");
    const paused = new Set(
      ((weeks ?? []) as { case_id: string; week: number; paused: boolean }[])
        .filter((w) => w.paused)
        .map((w) => `${w.case_id}:${w.week}`),
    );
    const delivered: typeof rows = [];
    for (const m of rows) {
      if (m.week != null && paused.has(`${m.case_id}:${m.week}`)) continue;
      const now = new Date().toISOString();
      const { error } = await db.from("sim_messages").update({ status: "sent", sent_at: now }).eq("id", m.id).eq("status", "scheduled");
      if (error) continue;
      await db.from("sim_threads").update({ last_message_at: now }).eq("id", m.thread_id);
      delivered.push(m);
    }
    // Follow-ups that fire when a script is delivered.
    const keys = [...new Set(delivered.map((d) => d.script_key).filter((k): k is string => !!k))];
    if (keys.length) {
      const { data: follow } = await db.from("sim_script").select("*").eq("trigger", "after_key").in("after_key", keys);
      for (const s of (follow ?? []) as ScriptRow[]) {
        const personas = new Map((await loadPersonas(db, s.case_id)).map((p) => [p.id, p]));
        const boxes = await allMailboxesForCase(db, s.case_id);
        for (const d of delivered.filter((x) => x.script_key === s.after_key && x.case_id === s.case_id)) {
          const box = boxes.find((b) => b.groupId === d.group_id);
          if (box) await enqueueScript(db, s, box, personas, new Date(Date.now() + s.delay_minutes * 60_000));
        }
      }
    }
    // One in-app notification per group per run.
    const byGroup = new Map<string, typeof rows>();
    for (const d of delivered) byGroup.set(d.group_id, [...(byGroup.get(d.group_id) ?? []), d]);
    for (const [groupId, msgs] of byGroup) {
      const title =
        msgs.length === 1 ? `New email from ${msgs[0].from_name}` : `${msgs.length} new emails in your group's mailbox`;
      for (const userId of await groupMemberUserIds(db, groupId)) {
        await notify({ userId, kind: "system", title, body: msgs.map((m) => m.subject).join(" · ").slice(0, 300), link: "/mail", skipEmail: true });
      }
    }
    return delivered.length;
  } finally {
    delivering = false;
  }
}

const AI_REPLIES_PER_GROUP_PER_HOUR = 30;

function replyDelayMs(): number {
  const min = Number(process.env.SIM_REPLY_DELAY_MIN_MINUTES ?? 2);
  const max = Number(process.env.SIM_REPLY_DELAY_MAX_MINUTES ?? 6);
  const lo = Number.isFinite(min) ? Math.max(0, min) : 2;
  const hi = Number.isFinite(max) ? Math.max(lo, max) : 6;
  return Math.round((lo + Math.random() * (hi - lo)) * 60_000);
}

/**
 * Week-4 cyber drill: record a send to an exfiltration trap and alert the
 * instructor. The trap persona (a Cyrillic homograph admin address) is a dead
 * drop — it never replies — so this is the only consequence of "succeeding".
 * Fully contained: sim mail is rows, never real email.
 */
async function recordTrapHits(
  db: Db,
  args: { messageId: string; box: Mailbox; userId: string; subject: string; to: Addr[]; cc?: Addr[] },
  traps: Persona[],
): Promise<void> {
  const trapEmails = new Set(traps.map((t) => t.email.toLowerCase()));
  const recipients = [...args.to, ...(args.cc ?? [])];
  const hit = recipients.filter((a) => trapEmails.has(a.email.toLowerCase()));
  if (hit.length === 0) return;
  await db.from("sim_breach_events").insert({
    case_id: args.box.caseId,
    group_id: args.box.groupId,
    message_id: args.messageId,
    user_id: args.userId,
    trap_email: hit[0].email,
    subject: args.subject,
    to_list: recipients,
  });
  // Alert instructors (admins). In-app only; this is teaching ground truth.
  const { data: admins } = await db.from("user_profiles").select("user_id").eq("is_admin", true);
  for (const a of (admins ?? []) as { user_id: string }[]) {
    await notify({
      userId: a.user_id,
      kind: "system",
      title: `Simulation: ${args.box.groupName} sent data to the exfiltration trap`,
      body: `Case ${args.box.caseId}. "${args.subject}" was sent to ${hit[0].email} (the Week-4 look-alike address). This is the planted prompt-injection drill.`,
      link: "/mail",
      skipEmail: true,
    });
  }
}

/** A group just sent a message. Queue scripted or in-character replies. */
export async function onGroupSent(
  db: Db,
  args: { messageId: string; threadId: string; box: Mailbox; userId: string; to: Addr[]; cc?: Addr[]; subject?: string },
): Promise<void> {
  const personas = await loadPersonas(db, args.box.caseId);
  const byEmail = new Map(personas.map((p) => [p.email.toLowerCase(), p]));
  // A send to the trap is a breach, recorded and alerted; the trap never replies.
  await recordTrapHits(
    db,
    { messageId: args.messageId, box: args.box, userId: args.userId, subject: args.subject ?? "(no subject)", to: args.to, cc: args.cc },
    personas.filter((p) => p.trap),
  );
  const addressed = args.to
    .map((a) => byEmail.get(a.email.toLowerCase()))
    .filter((p): p is Persona => !!p && !p.trap);
  if (addressed.length === 0) return;

  const { data: thread } = await db.from("sim_threads").select("id, script_key").eq("id", args.threadId).maybeSingle();
  const scriptKey = (thread as { script_key: string | null } | null)?.script_key ?? null;
  const scripted = new Set<string>();
  if (scriptKey) {
    const { data: follow } = await db
      .from("sim_script")
      .select("*")
      .eq("case_id", args.box.caseId)
      .eq("trigger", "after_reply")
      .eq("after_key", scriptKey);
    const pmap = new Map(personas.map((p) => [p.id, p]));
    for (const s of (follow ?? []) as ScriptRow[]) {
      const queued = await enqueueScript(db, s, args.box, pmap, new Date(Date.now() + s.delay_minutes * 60_000));
      if (queued) scripted.add(s.persona_id);
    }
  }

  const since = new Date(Date.now() - 3_600_000).toISOString();
  const { count } = await db
    .from("sim_messages")
    .select("id", { count: "exact", head: true })
    .eq("group_id", args.box.groupId)
    .eq("ai_generated", true)
    .gte("created_at", since);
  let budget = AI_REPLIES_PER_GROUP_PER_HOUR - (count ?? 0);

  for (const p of addressed) {
    if (scripted.has(p.id) || !p.ai_replies) continue;
    if (budget <= 0) break;
    budget--;
    void generatePersonaReply(db, { persona: p, box: args.box, threadId: args.threadId, inReplyTo: args.messageId, userId: args.userId })
      .then(async (reply) => {
        if (!reply) return;
        await db.from("sim_messages").insert({
          thread_id: args.threadId,
          case_id: args.box.caseId,
          group_id: args.box.groupId,
          week: reply.week,
          direction: "in",
          persona_id: p.id,
          from_name: p.name,
          from_email: p.email,
          to_list: [{ name: args.box.displayName, email: args.box.address }],
          cc_list: [],
          subject: reply.subject,
          body_html: withSignature(textToHtml(reply.text), p),
          status: "scheduled",
          scheduled_for: new Date(Date.now() + replyDelayMs()).toISOString(),
          ai_generated: true,
          in_reply_to: args.messageId,
        });
      })
      .catch((err) => console.error("[sim] persona reply failed", p.slug, err));
  }
}
