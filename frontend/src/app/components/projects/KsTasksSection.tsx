"use client";

/**
 * Tasks on a project that is a Kendry & Slate matter's workspace
 * (29 Dec 2026). One home for tasks: they live in K&S, so the Lists tab
 * shows the matter's K&S tasks here instead of Rose list rows, and adding a
 * task creates it in K&S (the server routes kind "task" there). Facts and
 * deadlines stay on the Rose list.
 */

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ExternalLink, Loader2, MessageSquare, Plus } from "lucide-react";
import {
    createProjectListItem,
    getKsMatterTasksForProject,
    ksMatterHref,
    type KsMatterRef,
    type KsTaskRow,
    type ListItem,
} from "@/app/lib/roseApi";

const STATUS_STYLE: Record<string, string> = {
    completed: "bg-green-50 text-green-700 border-green-200",
    in_progress: "bg-blue-50 text-blue-700 border-blue-200",
    not_started: "bg-gray-50 text-gray-600 border-gray-200",
    on_hold: "bg-amber-50 text-amber-700 border-amber-200",
};

function statusLabel(s: string) {
    return s.replace(/_/g, " ");
}

function due(t: KsTaskRow): { text: string; cls: string } | null {
    if (!t.due_date) return null;
    const d = new Date(t.due_date);
    const text = new Intl.DateTimeFormat("en-AU", {
        timeZone: "Australia/Sydney",
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(d);
    if (t.status === "completed") return { text, cls: "bg-gray-100 text-gray-500" };
    const ms = d.getTime() - Date.now();
    if (ms < 0) return { text: `Overdue · ${text}`, cls: "border border-red-200 bg-red-50 text-red-700" };
    if (ms < 72 * 3600 * 1000) return { text: `Due soon · ${text}`, cls: "border border-amber-200 bg-amber-50 text-amber-800" };
    return { text, cls: "bg-gray-100 text-gray-600" };
}

export function KsTasksSection({
    projectId,
    matter,
    search,
    canEdit,
    legacyRoseTasks,
    onAskRose,
}: {
    projectId: string;
    matter: KsMatterRef;
    search: string;
    canEdit: boolean;
    /** Rose "task" rows created before tasks moved to K&S. Shown, not lost. */
    legacyRoseTasks: ListItem[];
    onAskRose: (task: KsTaskRow) => void;
}) {
    const [tasks, setTasks] = useState<KsTaskRow[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [title, setTitle] = useState("");
    const [dueAt, setDueAt] = useState("");
    const [saving, setSaving] = useState(false);
    const [showDone, setShowDone] = useState(false);

    const load = useCallback(async () => {
        const r = await getKsMatterTasksForProject(projectId);
        if (!r) {
            setError("Couldn't load the matter's tasks from Kendry & Slate.");
            setTasks([]);
            return;
        }
        setTasks(r.tasks);
    }, [projectId]);

    useEffect(() => {
        void load();
    }, [load]);

    const visible = useMemo(() => {
        const q = search.trim().toLowerCase();
        return (tasks ?? [])
            .filter((t) => showDone || t.status !== "completed")
            .filter(
                (t) =>
                    !q ||
                    t.title.toLowerCase().includes(q) ||
                    (t.assignee ?? "").toLowerCase().includes(q) ||
                    (t.workstream ?? "").toLowerCase().includes(q),
            )
            .sort((a, b) => (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999"));
    }, [tasks, search, showDone]);

    const open = (tasks ?? []).filter((t) => t.status !== "completed").length;
    const doneCount = (tasks ?? []).length - open;

    async function add() {
        if (!title.trim() || saving) return;
        setSaving(true);
        setError(null);
        try {
            await createProjectListItem(projectId, {
                kind: "task",
                title: title.trim(),
                due_at: dueAt ? new Date(dueAt).toISOString() : null,
            });
            setTitle("");
            setDueAt("");
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : "Couldn't add the task.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <section className="mb-8">
            <div className="mb-2 flex items-baseline justify-between gap-3">
                <h2 className="text-sm font-semibold text-gray-800">
                    Tasks
                    <span className="ml-2 text-xs font-normal text-gray-400">
                        {tasks === null ? "…" : `${open} open`}
                    </span>
                </h2>
                <Link
                    href={ksMatterHref(matter.id)}
                    className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800"
                    title="Edit tasks, assignees, hours and time in Kendry & Slate"
                >
                    Kendry &amp; Slate <ExternalLink className="h-3 w-3" />
                </Link>
            </div>
            <p className="mb-2 text-xs text-gray-500">
                This project is the matter <span className="font-medium text-gray-700">{matter.title}</span>, so its tasks
                live in Kendry &amp; Slate. Change status, assignees and time there; ask Rose about a task from here.
            </p>
            {error && (
                <div className="mb-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>
            )}
            {tasks === null ? (
                <div className="flex justify-center py-6">
                    <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                </div>
            ) : visible.length === 0 ? (
                <p className="mb-2 rounded-lg border border-dashed border-gray-200 bg-gray-50/60 px-4 py-4 text-center text-xs text-gray-500">
                    {search ? "No tasks match." : "No open tasks on this matter."}
                </p>
            ) : (
                <ul className="space-y-1.5">
                    {visible.map((t) => {
                        const badge = due(t);
                        return (
                            <li
                                key={t.id}
                                className="group flex items-start gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2"
                            >
                                <span
                                    className={`mt-0.5 shrink-0 rounded border px-1.5 py-0.5 text-[10px] capitalize ${STATUS_STYLE[t.status] ?? STATUS_STYLE.not_started}`}
                                >
                                    {statusLabel(t.status)}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className={`text-sm ${t.status === "completed" ? "text-gray-400 line-through" : "text-gray-900"}`}>
                                        {t.title}
                                    </div>
                                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-gray-500">
                                        {badge && <span className={`rounded px-1.5 py-0.5 ${badge.cls}`}>{badge.text}</span>}
                                        {t.assignee && <span>{t.assignee}</span>}
                                        {t.workstream && <span className="text-gray-400">· {t.workstream}</span>}
                                        {t.estimated_total_hours > 0 && (
                                            <span className="text-gray-400">
                                                · {t.actual_hours}/{t.estimated_total_hours} h
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <button
                                    onClick={() => onAskRose(t)}
                                    className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-xs text-gray-500 opacity-70 hover:bg-gray-100 hover:text-gray-900 group-hover:opacity-100"
                                    title="Start a chat about this task"
                                >
                                    <MessageSquare className="h-3.5 w-3.5" /> Ask Rose
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
            {doneCount > 0 && (
                <button onClick={() => setShowDone((v) => !v)} className="mt-2 text-xs text-gray-500 hover:text-gray-800">
                    {showDone ? "Hide" : "Show"} {doneCount} completed
                </button>
            )}
            {canEdit && (
                <div className="mt-2 flex items-center gap-2">
                    <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") void add();
                        }}
                        placeholder="Add a task to the matter in Kendry & Slate"
                        className="min-w-0 flex-1 rounded-md border border-gray-200 px-3 py-1.5 text-sm outline-none focus:border-gray-400"
                    />
                    <input
                        type="datetime-local"
                        value={dueAt}
                        onChange={(e) => setDueAt(e.target.value)}
                        className="rounded-md border border-gray-200 px-2 py-1.5 text-xs text-gray-600"
                        title="Due"
                    />
                    <button
                        onClick={() => void add()}
                        disabled={saving || !title.trim()}
                        className="inline-flex items-center gap-1 rounded-md bg-gray-900 px-3 py-1.5 text-xs text-white disabled:opacity-40"
                    >
                        {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                        Add
                    </button>
                </div>
            )}
            {legacyRoseTasks.length > 0 && (
                <details className="mt-3 rounded-lg border border-gray-100 bg-gray-50/60 px-3 py-2 text-xs text-gray-600">
                    <summary className="cursor-pointer">
                        {legacyRoseTasks.length} earlier Rose to-do{legacyRoseTasks.length === 1 ? "" : "s"} on this list
                    </summary>
                    <p className="mt-1 text-gray-500">
                        Added before this project&apos;s tasks moved to Kendry &amp; Slate. Kept for reference.
                    </p>
                    <ul className="mt-1 list-disc pl-5">
                        {legacyRoseTasks.map((i) => (
                            <li key={i.id}>
                                {i.title} <span className="text-gray-400">({i.status.replace("_", " ")})</span>
                            </li>
                        ))}
                    </ul>
                </details>
            )}
        </section>
    );
}
