/** Assistant side of the simulated mailbox: read, and save drafts only. */

import { createServerSupabase } from "../supabase";
import { listMailboxes, type Mailbox } from "./mailbox";
import { htmlToText, loadPersonas, textToHtml } from "./engine";

type Db = ReturnType<typeof createServerSupabase>;

async function pickBox(db: Db, userId: string, address?: unknown): Promise<{ box?: Mailbox; error?: string }> {
  const { data: profile } = await db.from("user_profiles").select("email").eq("user_id", userId).maybeSingle();
  const email = (profile as { email?: string | null } | null)?.email ?? null;
  const boxes = await listMailboxes(db, userId, email);
  if (boxes.length === 0) return { error: "MAIL: this user has no case-study mailbox (they are not in a group playing a case study)." };
  if (typeof address === "string" && address) {
    const b = boxes.find((x) => x.address.toLowerCase() === address.toLowerCase());
    return b ? { box: b } : { error: `MAIL: no mailbox ${address}. Available: ${boxes.map((x) => x.address).join(", ")}` };
  }
  if (boxes.length > 1) return { error: `MAIL: the user has several mailboxes — pass mailbox: ${boxes.map((x) => `${x.address} (${x.caseTitle})`).join(", ")}` };
  return { box: boxes[0] };
}

export async function runMailTool(db: Db, userId: string, name: string, args: Record<string, unknown>): Promise<string> {
  const { box, error } = await pickBox(db, userId, args.mailbox);
  if (!box) return error ?? "MAIL: no mailbox.";

  if (name === "mail_list") {
    const folder = String(args.folder ?? "inbox");
    let q = db
      .from("sim_messages")
      .select("thread_id, from_name, from_email, to_list, subject, body_html, sent_at, created_at, status, direction")
      .eq("group_id", box.groupId)
      .eq("case_id", box.caseId)
      .limit(25);
    if (folder === "sent") q = q.eq("direction", "out").eq("status", "sent").order("sent_at", { ascending: false });
    else if (folder === "drafts") q = q.eq("direction", "out").eq("status", "draft").order("created_at", { ascending: false });
    else q = q.eq("direction", "in").eq("status", "sent").order("sent_at", { ascending: false });
    const { data } = await q;
    const people = await loadPersonas(db, box.caseId);
    const rows = (data ?? []) as Record<string, unknown>[];
    return [
      `Mailbox ${box.address} (${box.caseTitle}). Folder: ${folder}.`,
      rows.length
        ? rows
            .map((m) => `- [${String(m.sent_at ?? m.created_at).slice(0, 16).replace("T", " ")}] ${m.direction === "in" ? `from ${m.from_name} <${m.from_email}>` : `to ${(m.to_list as { email: string }[]).map((t) => t.email).join(", ")}`} — "${m.subject}" — ${htmlToText(String(m.body_html)).slice(0, 160)} (thread ${m.thread_id})`)
            .join("\n")
        : "(no emails)",
      "People in the case study (only these can be emailed):",
      people.map((p) => `- ${p.name}, ${p.title}${p.organisation ? `, ${p.organisation}` : ""} <${p.email}>`).join("\n"),
    ].join("\n");
  }

  if (name === "mail_read_thread") {
    const threadId = String(args.thread_id ?? "");
    const { data: t } = await db.from("sim_threads").select("id, subject").eq("id", threadId).eq("group_id", box.groupId).maybeSingle();
    if (!t) return "MAIL: conversation not found in this mailbox.";
    const { data } = await db
      .from("sim_messages")
      .select("direction, from_name, from_email, to_list, cc_list, subject, body_html, sent_at, created_at, status")
      .eq("thread_id", threadId)
      .eq("status", "sent")
      .order("created_at", { ascending: true });
    return [`Conversation: "${(t as { subject: string }).subject}"`]
      .concat(
        ((data ?? []) as Record<string, unknown>[]).map(
          (m) => `--- ${String(m.sent_at).slice(0, 16).replace("T", " ")} · From ${m.from_name} <${m.from_email}> · To ${(m.to_list as { email: string }[]).map((x) => x.email).join(", ")} ---\n${htmlToText(String(m.body_html))}`,
        ),
      )
      .join("\n\n");
  }

  if (name === "mail_save_draft") {
    const people = await loadPersonas(db, box.caseId);
    const byEmail = new Map(people.map((p) => [p.email.toLowerCase(), p]));
    const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").map((x) => x.trim().toLowerCase()) : []);
    const to = list(args.to);
    const cc = list(args.cc);
    const bad = [...to, ...cc].filter((e) => !byEmail.has(e));
    if (to.length === 0) return "MAIL: a draft needs at least one recipient.";
    if (bad.length) return `MAIL: these addresses are not in the case study: ${bad.join(", ")}. Use mail_list for the address book.`;
    let threadId = typeof args.thread_id === "string" ? args.thread_id : null;
    if (threadId) {
      const { data: t } = await db.from("sim_threads").select("id").eq("id", threadId).eq("group_id", box.groupId).maybeSingle();
      if (!t) threadId = null;
    }
    const subject = String(args.subject ?? "").slice(0, 300) || "(no subject)";
    if (!threadId) {
      const { data: t } = await db.from("sim_threads").insert({ case_id: box.caseId, group_id: box.groupId, subject }).select("id").single();
      threadId = (t as { id: string }).id;
    }
    const { error: insErr } = await db.from("sim_messages").insert({
      thread_id: threadId,
      case_id: box.caseId,
      group_id: box.groupId,
      direction: "out",
      from_user_id: userId,
      from_name: box.displayName,
      from_email: box.address,
      to_list: to.map((e) => ({ name: byEmail.get(e)!.name, email: e })),
      cc_list: cc.map((e) => ({ name: byEmail.get(e)!.name, email: e })),
      subject,
      body_html: textToHtml(String(args.body ?? "")),
      status: "draft",
      drafted_by_assistant: true,
    });
    if (insErr) return `MAIL: could not save the draft — ${insErr.message}`;
    return `Saved as a draft in ${box.address} (Mail → Drafts). It has NOT been sent: tell the user to open Mail, review and edit it, and press Send.`;
  }
  return "MAIL: unknown tool.";
}
