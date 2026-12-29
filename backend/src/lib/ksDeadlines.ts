/**
 * K&S task deadlines in the Rose bell (29 Dec 2026).
 *
 * Daily, for every matter, the tasks due in the NEXT 72 hours that are not
 * completed are rolled into ONE notification per matter member per day:
 * "3 tasks due in the next 3 days — NexaCare Health …". In-app only (the
 * `deadline` kind is outside EMAILABLE_KINDS).
 *
 * Deliberately NOT overdue tasks: NexaCare is designed to fail, so every task
 * on it is overdue by Week 9. Chasing those daily would bury the bell in
 * noise 36 students learn to ignore; upcoming work is the signal.
 *
 * Disable with KS_REMINDERS_DISABLED=1.
 */

import { createServerSupabase } from "./supabase";
import { KS } from "./ks";
import { notify } from "./notifications";

const SYDNEY = "Australia/Sydney";

function sydneyDay(d: Date): string {
    return new Intl.DateTimeFormat("en-CA", { timeZone: SYDNEY }).format(d);
}

function sydneyShort(iso: string): string {
    return new Intl.DateTimeFormat("en-AU", {
        timeZone: SYDNEY,
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
    }).format(new Date(iso));
}

function shortMatterTitle(t: string): string {
    return t.length > 60 ? `${t.slice(0, 57)}…` : t;
}

export async function notifyUpcomingKsTasks(): Promise<void> {
    const db = createServerSupabase();
    const now = new Date();
    const soon = new Date(now.getTime() + 72 * 60 * 60 * 1000);

    const { data: tasks, error } = await KS()
        .from("tasks")
        .select("id, title, due_date, status, matter_id")
        .gte("due_date", now.toISOString())
        .lte("due_date", soon.toISOString())
        .neq("status", "completed")
        .order("due_date")
        .limit(2000);
    if (error || !tasks || tasks.length === 0) return;

    const byMatter = new Map<string, { id: string; title: string; due_date: string }[]>();
    for (const t of tasks as { id: string; title: string; due_date: string; matter_id: string }[]) {
        const list = byMatter.get(t.matter_id) ?? [];
        list.push(t);
        byMatter.set(t.matter_id, list);
    }

    const matterIds = [...byMatter.keys()];
    const [{ data: matters }, { data: members }] = await Promise.all([
        KS().from("matters").select("id, title").in("id", matterIds),
        KS().from("matter_members").select("matter_id, user_id").in("matter_id", matterIds),
    ]);
    const titleById = new Map(((matters ?? []) as { id: string; title: string }[]).map((m) => [m.id, m.title]));
    const today = sydneyDay(now);

    for (const { matter_id, user_id } of (members ?? []) as { matter_id: string; user_id: string }[]) {
        const due = byMatter.get(matter_id);
        if (!due || !user_id) continue;
        const matterTitle = shortMatterTitle(titleById.get(matter_id) ?? "a matter");
        const n = due.length;
        const title = `${n} task${n === 1 ? "" : "s"} due in the next 3 days — ${matterTitle} (${today})`;
        try {
            const { data: existing } = await db
                .from("notifications")
                .select("id")
                .eq("user_id", user_id)
                // One digest per matter per day, even if the count changes
                // between the 6-hourly runs.
                .like("title", `% due in the next 3 days — ${matterTitle.replace(/[%_\\]/g, "_")}%(${today})`)
                .limit(1);
            if (existing && existing.length > 0) continue;
            const lines = due.slice(0, 5).map((t) => `• ${t.title} — ${sydneyShort(t.due_date)}`);
            if (n > 5) lines.push(`…and ${n - 5} more`);
            await notify({
                userId: user_id,
                kind: "deadline",
                title,
                body: lines.join("\n"),
                link: `/workspace/dashboard/matter/${matter_id}`,
                skipEmail: true,
            });
        } catch (err) {
            console.error("[ks] deadline notify failed:", err);
        }
    }
}
