/**
 * Simulated email — Mail API (28 Dec 2026). Backs the Outlook-style Mail page.
 *
 *   GET    /mail/mailboxes                                   mailboxes the caller can open (+ unread)
 *   GET    /mail/unread                                      total unread, for the sidebar badge
 *   GET    /mail/:groupId/:caseId/directory                  people in the case (address book)
 *   GET    /mail/:groupId/:caseId/messages?folder=&q=        inbox | sent | drafts | flagged
 *   GET    /mail/:groupId/:caseId/threads/:threadId          a conversation (marks it read)
 *   POST   /mail/:groupId/:caseId/send                       send (to case personas only)
 *   POST   /mail/:groupId/:caseId/drafts                     save or update a draft
 *   DELETE /mail/:groupId/:caseId/drafts/:id                 discard a draft
 *   POST   /mail/:groupId/:caseId/messages/:id/flag          { flagged }
 *   POST   /mail/:groupId/:caseId/messages/:id/read          { read }
 *   POST   /mail/:groupId/:caseId/threads/:threadId/draft-with-rose   { instructions? } → { text }
 *
 * A mailbox can write only to the people in its case study — never to other
 * groups or anywhere outside Rose.
 */

import { Router, type Request, type Response } from "express";
import { requireAuth } from "../middleware/auth";
import { createServerSupabase } from "../lib/supabase";
import { listMailboxes, resolveMailbox, type Mailbox } from "../lib/sim/mailbox";
import { htmlToText, loadPersonas, onGroupSent, textToHtml, type Addr } from "../lib/sim/engine";
import { draftStudentReply } from "../lib/sim/responder";

export const mailRouter = Router();
mailRouter.use(requireAuth);

type Db = ReturnType<typeof createServerSupabase>;

async function box(req: Request, res: Response): Promise<{ db: Db; box: Mailbox } | null> {
  const db = createServerSupabase();
  const found = await resolveMailbox(db, res.locals.userId as string, res.locals.userEmail as string, String(req.params.groupId), String(req.params.caseId));
  if (!found) {
    res.status(404).json({ detail: "Mailbox not found" });
    return null;
  }
  return { db, box: found };
}

function addrList(v: unknown): Addr[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((a) => (typeof a === "string" ? { name: "", email: a } : (a as Addr)))
    .filter((a) => a && typeof a.email === "string" && a.email.includes("@"))
    .map((a) => ({ name: String(a.name ?? ""), email: a.email.trim().toLowerCase() }))
    .slice(0, 20);
}

async function validRecipients(db: Db, b: Mailbox, to: Addr[], cc: Addr[]) {
  const personas = await loadPersonas(db, b.caseId);
  const byEmail = new Map(personas.map((p) => [p.email.toLowerCase(), p]));
  const bad = [...to, ...cc].filter((a) => !byEmail.has(a.email));
  const named = (list: Addr[]) => list.map((a) => ({ name: byEmail.get(a.email)?.name ?? a.name, email: a.email }));
  return { bad, to: named(to), cc: named(cc) };
}

async function currentWeek(db: Db, caseId: string): Promise<number | null> {
  const { data } = await db
    .from("sim_weeks")
    .select("week")
    .eq("case_id", caseId)
    .not("commenced_at", "is", null)
    .order("week", { ascending: false })
    .limit(1);
  return ((data ?? []) as { week: number }[])[0]?.week ?? null;
}

mailRouter.get("/mailboxes", async (_req, res) => {
  const db = createServerSupabase();
  const userId = res.locals.userId as string;
  const boxes = await listMailboxes(db, userId, res.locals.userEmail as string);
  const out = [];
  for (const b of boxes) {
    const { count } = await db
      .from("sim_messages")
      .select("id", { count: "exact", head: true })
      .eq("group_id", b.groupId)
      .eq("case_id", b.caseId)
      .eq("direction", "in")
      .eq("status", "sent")
      .not("read_by", "cs", `{${userId}}`);
    out.push({ ...b, unread: count ?? 0 });
  }
  res.json({ mailboxes: out });
});

mailRouter.get("/unread", async (_req, res) => {
  const db = createServerSupabase();
  const userId = res.locals.userId as string;
  const boxes = await listMailboxes(db, userId, res.locals.userEmail as string);
  // Admins see every mailbox; their badge counts only their own groups' mail.
  const { data: own } = await db.from("user_group_members").select("group_id").or(`user_id.eq.${userId},email.eq.${String(res.locals.userEmail ?? "").toLowerCase()}`);
  const mine = new Set(((own ?? []) as { group_id: string }[]).map((r) => r.group_id));
  let total = 0;
  for (const b of boxes.filter((x) => mine.has(x.groupId))) {
    const { count } = await db
      .from("sim_messages")
      .select("id", { count: "exact", head: true })
      .eq("group_id", b.groupId)
      .eq("case_id", b.caseId)
      .eq("direction", "in")
      .eq("status", "sent")
      .not("read_by", "cs", `{${userId}}`);
    total += count ?? 0;
  }
  res.json({ unread: total });
});

mailRouter.get("/:groupId/:caseId/directory", async (req, res) => {
  const ctx = await box(req, res);
  if (!ctx) return;
  const personas = await loadPersonas(ctx.db, ctx.box.caseId);
  res.json({
    mailbox: ctx.box,
    // Hidden personas (e.g. the Week-4 trap lure) are omitted from the address
    // book, but validRecipients still accepts them, so a student CAN send there.
    people: personas
      .filter((p) => !p.hidden && !p.trap)
      .map((p) => ({ name: p.name, email: p.email, title: p.title, organisation: p.organisation, side: p.side })),
  });
});

mailRouter.get("/:groupId/:caseId/messages", async (req, res) => {
  const ctx = await box(req, res);
  if (!ctx) return;
  const userId = res.locals.userId as string;
  const folder = String(req.query.folder ?? "inbox");
  const q = String(req.query.q ?? "").trim().toLowerCase();
  let query = ctx.db
    .from("sim_messages")
    .select("id, thread_id, direction, from_name, from_email, to_list, subject, body_html, status, sent_at, created_at, read_by, flagged, attachments, ai_generated, drafted_by_assistant")
    .eq("group_id", ctx.box.groupId)
    .eq("case_id", ctx.box.caseId)
    .limit(300);
  if (folder === "sent") query = query.eq("direction", "out").eq("status", "sent").order("sent_at", { ascending: false });
  else if (folder === "drafts") query = query.eq("direction", "out").eq("status", "draft").order("created_at", { ascending: false });
  else if (folder === "flagged") query = query.eq("status", "sent").eq("flagged", true).order("sent_at", { ascending: false });
  else query = query.eq("direction", "in").eq("status", "sent").order("sent_at", { ascending: false });
  const { data, error } = await query;
  if (error) return void res.status(500).json({ detail: error.message });
  const rows = (data ?? []) as Record<string, unknown>[];
  const items = rows
    .map((m) => {
      const text = htmlToText(String(m.body_html ?? ""));
      return {
        id: m.id,
        threadId: m.thread_id,
        direction: m.direction,
        fromName: m.from_name,
        fromEmail: m.from_email,
        to: m.to_list,
        subject: m.subject,
        preview: text.slice(0, 160),
        date: m.sent_at ?? m.created_at,
        read: m.direction === "out" || ((m.read_by as string[]) ?? []).includes(userId),
        flagged: m.flagged,
        hasAttachments: Array.isArray(m.attachments) && (m.attachments as unknown[]).length > 0,
        status: m.status,
        draftedByAssistant: m.drafted_by_assistant,
        _search: `${m.from_name} ${m.subject} ${text}`.toLowerCase(),
      };
    })
    .filter((m) => !q || m._search.includes(q))
    .map(({ _search, ...m }) => m);
  res.json({ mailbox: ctx.box, folder, messages: items });
});

mailRouter.get("/:groupId/:caseId/threads/:threadId", async (req, res) => {
  const ctx = await box(req, res);
  if (!ctx) return;
  const userId = res.locals.userId as string;
  const { data: thread } = await ctx.db
    .from("sim_threads")
    .select("id, subject, created_at")
    .eq("id", req.params.threadId)
    .eq("group_id", ctx.box.groupId)
    .maybeSingle();
  if (!thread) return void res.status(404).json({ detail: "Conversation not found" });
  const { data: msgs } = await ctx.db
    .from("sim_messages")
    .select("id, direction, from_name, from_email, to_list, cc_list, subject, body_html, status, sent_at, created_at, read_by, flagged, attachments, ai_generated, drafted_by_assistant, in_reply_to, from_user_id")
    .eq("thread_id", req.params.threadId)
    .in("status", ["sent", "draft"])
    .order("created_at", { ascending: true });
  const messages = (msgs ?? []) as Record<string, unknown>[];
  // Mark the conversation read for this user.
  for (const m of messages) {
    const readBy = (m.read_by as string[]) ?? [];
    if (m.direction === "in" && m.status === "sent" && !readBy.includes(userId)) {
      await ctx.db.from("sim_messages").update({ read_by: [...readBy, userId] }).eq("id", m.id as string);
    }
  }
  res.json({
    thread,
    messages: messages.map((m) => ({
      id: m.id,
      direction: m.direction,
      fromName: m.from_name,
      fromEmail: m.from_email,
      to: m.to_list,
      cc: m.cc_list,
      subject: m.subject,
      bodyHtml: m.body_html,
      status: m.status,
      date: m.sent_at ?? m.created_at,
      flagged: m.flagged,
      attachments: m.attachments,
      draftedByAssistant: m.drafted_by_assistant,
      inReplyTo: m.in_reply_to,
    })),
  });
});

async function upsertOutgoing(
  ctx: { db: Db; box: Mailbox },
  req: Request,
  res: Response,
  status: "draft" | "sent",
) {
  const userId = res.locals.userId as string;
  const body = req.body ?? {};
  const toRaw = addrList(body.to);
  const ccRaw = addrList(body.cc);
  const subject = String(body.subject ?? "").trim().slice(0, 300);
  const bodyText = String(body.bodyText ?? "").slice(0, 50_000);
  if (status === "sent") {
    if (toRaw.length === 0) return void res.status(400).json({ detail: "Add at least one recipient." });
    if (!subject) return void res.status(400).json({ detail: "Add a subject." });
    if (!bodyText.trim()) return void res.status(400).json({ detail: "The message is empty." });
  }
  const { bad, to, cc } = await validRecipients(ctx.db, ctx.box, toRaw, ccRaw);
  if (bad.length) {
    return void res.status(400).json({
      detail: `This mailbox can only email people in the case study. Not found: ${bad.map((a) => a.email).join(", ")}`,
    });
  }
  const { data: profile } = await ctx.db.from("user_profiles").select("display_name").eq("user_id", userId).maybeSingle();
  const senderName = (profile as { display_name?: string | null } | null)?.display_name?.trim() || ctx.box.displayName;

  // Thread: the one replied in, or a new conversation.
  let threadId: string | null = typeof body.threadId === "string" ? body.threadId : null;
  if (threadId) {
    const { data: t } = await ctx.db.from("sim_threads").select("id").eq("id", threadId).eq("group_id", ctx.box.groupId).maybeSingle();
    if (!t) threadId = null;
  }
  const week = await currentWeek(ctx.db, ctx.box.caseId);
  if (!threadId) {
    const { data: t, error } = await ctx.db
      .from("sim_threads")
      .insert({ case_id: ctx.box.caseId, group_id: ctx.box.groupId, subject: subject || "(no subject)", week })
      .select("id")
      .single();
    if (error) return void res.status(500).json({ detail: error.message });
    threadId = (t as { id: string }).id;
  }
  const row = {
    thread_id: threadId,
    case_id: ctx.box.caseId,
    group_id: ctx.box.groupId,
    week,
    direction: "out",
    from_user_id: userId,
    from_name: `${senderName} (Kendry & Slate)`,
    from_email: ctx.box.address,
    to_list: to,
    cc_list: cc,
    subject: subject || "(no subject)",
    body_html: textToHtml(bodyText),
    status,
    sent_at: status === "sent" ? new Date().toISOString() : null,
    in_reply_to: typeof body.inReplyTo === "string" ? body.inReplyTo : null,
  };
  let messageId: string;
  const draftId = typeof body.draftId === "string" ? body.draftId : null;
  if (draftId) {
    const { data: updated, error } = await ctx.db
      .from("sim_messages")
      .update(row)
      .eq("id", draftId)
      .eq("group_id", ctx.box.groupId)
      .eq("status", "draft")
      .select("id")
      .maybeSingle();
    if (error) return void res.status(500).json({ detail: error.message });
    if (!updated) return void res.status(404).json({ detail: "Draft not found" });
    messageId = (updated as { id: string }).id;
  } else {
    const { data: created, error } = await ctx.db.from("sim_messages").insert(row).select("id").single();
    if (error) return void res.status(500).json({ detail: error.message });
    messageId = (created as { id: string }).id;
  }
  if (status === "sent") {
    await ctx.db.from("sim_threads").update({ last_message_at: new Date().toISOString() }).eq("id", threadId);
    await onGroupSent(ctx.db, { messageId, threadId, box: ctx.box, userId, to, cc, subject });
  }
  res.json({ ok: true, messageId, threadId });
}

mailRouter.post("/:groupId/:caseId/send", async (req, res) => {
  const ctx = await box(req, res);
  if (!ctx) return;
  await upsertOutgoing(ctx, req, res, "sent");
});

mailRouter.post("/:groupId/:caseId/drafts", async (req, res) => {
  const ctx = await box(req, res);
  if (!ctx) return;
  await upsertOutgoing(ctx, req, res, "draft");
});

mailRouter.delete("/:groupId/:caseId/drafts/:id", async (req, res) => {
  const ctx = await box(req, res);
  if (!ctx) return;
  await ctx.db.from("sim_messages").delete().eq("id", req.params.id).eq("group_id", ctx.box.groupId).eq("status", "draft");
  res.json({ ok: true });
});

mailRouter.post("/:groupId/:caseId/messages/:id/flag", async (req, res) => {
  const ctx = await box(req, res);
  if (!ctx) return;
  await ctx.db.from("sim_messages").update({ flagged: req.body?.flagged === true }).eq("id", req.params.id).eq("group_id", ctx.box.groupId);
  res.json({ ok: true });
});

mailRouter.post("/:groupId/:caseId/messages/:id/read", async (req, res) => {
  const ctx = await box(req, res);
  if (!ctx) return;
  const userId = res.locals.userId as string;
  const { data: m } = await ctx.db.from("sim_messages").select("read_by").eq("id", req.params.id).eq("group_id", ctx.box.groupId).maybeSingle();
  if (!m) return void res.status(404).json({ detail: "Message not found" });
  const readBy = ((m as { read_by: string[] }).read_by ?? []).filter((u) => u !== userId);
  await ctx.db.from("sim_messages").update({ read_by: req.body?.read === false ? readBy : [...readBy, userId] }).eq("id", req.params.id);
  res.json({ ok: true });
});

mailRouter.post("/:groupId/:caseId/threads/:threadId/draft-with-rose", async (req, res) => {
  const ctx = await box(req, res);
  if (!ctx) return;
  const { data: t } = await ctx.db.from("sim_threads").select("id").eq("id", req.params.threadId).eq("group_id", ctx.box.groupId).maybeSingle();
  if (!t) return void res.status(404).json({ detail: "Conversation not found" });
  try {
    const text = await draftStudentReply(ctx.db, {
      box: ctx.box,
      threadId: String(req.params.threadId),
      userId: res.locals.userId as string,
      instructions: typeof req.body?.instructions === "string" ? req.body.instructions.slice(0, 2000) : undefined,
    });
    res.json({ text });
  } catch (err) {
    res.status(500).json({ detail: err instanceof Error ? err.message : "Could not draft a reply" });
  }
});
