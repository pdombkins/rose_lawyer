"use client";

/**
 * Admin → Simulation (28 Dec 2026). The one switch per case-study week.
 * Commence = start the week: for a case with a weekly release (Ostrel) that
 * week's Library folders, K&S tasks, time entries and task statuses are
 * released first, then the opening emails go to every group's mailbox (each
 * once), and follow-ups and in-character replies run from there. No = pause:
 * anything not yet delivered for that week is held. Reset removes everything
 * the week produced so it can be run again (testing, or a re-run).
 */

import { useCallback, useEffect, useState } from "react";
import { Mail, RotateCcw, Loader2 } from "lucide-react";
import { adminGetSimulation, adminSimulationAction, type SimCaseStatus } from "@/app/lib/roseApi";

export function SimulationPanel() {
    const [cases, setCases] = useState<SimCaseStatus[] | null>(null);
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState<string | null>(null);

    const load = useCallback(async () => {
        try {
            setCases((await adminGetSimulation()).cases);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Could not load the simulation.");
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const act = async (c: SimCaseStatus, week: number, action: "commence" | "pause" | "reset") => {
        const label = `Week ${week} of ${c.title}`;
        const ok =
            action === "commence"
                ? window.confirm(
                      c.releases
                          ? `Start ${label}? This releases the week's documents, tasks and time entries to every group's matter, then sends its opening emails to all ${c.groups} group mailboxes.`
                          : `Start ${label}? Its opening emails go to all ${c.groups} group mailboxes now.`,
                  )
                : action === "pause"
                  ? window.confirm(`Pause ${label}? Emails not yet delivered are held until you switch it back on.`)
                  : window.confirm(`Reset ${label}? This deletes every email the week produced in every group's mailbox, including the groups' replies. It cannot be undone. Released documents, tasks and time stay released.`);
        if (!ok) return;
        setBusy(`${c.id}:${week}`);
        setError(null);
        setDone(null);
        try {
            const r = await adminSimulationAction(c.id, week, action);
            if (action === "commence") {
                const rel = r.release;
                const parts = rel
                    ? [
                          rel.folders_linked ? `${rel.folders_linked} folder links` : "",
                          rel.tasks_created ? `${rel.tasks_created} new tasks` : "",
                          rel.time_entries_released ? `${rel.time_entries_released} time entries` : "",
                          rel.task_statuses_set ? `${rel.task_statuses_set} task statuses` : "",
                      ].filter(Boolean)
                    : [];
                setDone(
                    `${label} started. ${rel ? (parts.length ? `Released ${parts.join(", ")}. ` : "Nothing new to release. ") : ""}${r.queued ?? 0} email${r.queued === 1 ? "" : "s"} queued across ${r.groups ?? 0} group${r.groups === 1 ? "" : "s"}.`,
                );
            }
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : "That didn't work.");
        } finally {
            setBusy(null);
        }
    };

    return (
        <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
            <div className="mb-1 flex items-center gap-2">
                <Mail className="h-4 w-4 text-gray-500" />
                <h2 className="text-sm font-semibold text-gray-900">Simulation — case-study email</h2>
            </div>
            <p className="mb-4 text-xs text-gray-500">
                This is the only weekly step. <strong>Commence</strong> starts the week for every group playing that case: where the case has a weekly
                release (Ostrel), that week&apos;s documents, tasks and time entries are released first, then the opening emails go out. Follow-ups and
                in-character replies run by themselves. Pausing holds undelivered emails; it does not take documents back. Only admins see this.
            </p>
            {error && <p className="mb-3 text-xs text-red-600">{error}</p>}
            {done && <p className="mb-3 text-xs text-green-700">{done}</p>}
            {!cases ? (
                <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
            ) : cases.length === 0 ? (
                <p className="text-xs text-gray-500">No case studies are set up for email yet.</p>
            ) : (
                <div className="space-y-6">
                    {cases.map((c) => (
                        <div key={c.id}>
                            <p className="mb-2 text-sm font-medium text-gray-900">
                                {c.title} <span className="font-normal text-gray-500">· {c.groups} group{c.groups === 1 ? "" : "s"}{c.releases ? " · releases documents, tasks and time each week" : ""}</span>
                            </p>
                            <ul className="divide-y divide-gray-100 rounded-lg ring-1 ring-gray-200">
                                {c.weeks.map((w) => {
                                    const on = !!w.commencedAt && !w.paused;
                                    const key = `${c.id}:${w.week}`;
                                    return (
                                        <li key={w.week} className="flex flex-wrap items-center gap-3 px-3 py-2">
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm text-gray-900">
                                                    Week {w.week}
                                                    {w.title ? ` — ${w.title}` : ""}
                                                </p>
                                                <p className="text-[11px] text-gray-500">
                                                    {w.scripted} scripted email{w.scripted === 1 ? "" : "s"} ({w.opening} opening)
                                                    {w.commencedAt
                                                        ? ` · commenced ${new Date(w.commencedAt).toLocaleString("en-AU", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} · ${w.delivered} delivered · ${w.queued} queued · ${w.replies} group replies${w.paused ? " · paused" : ""}`
                                                        : " · not started"}
                                                </p>
                                            </div>
                                            <div className="inline-flex rounded-lg bg-gray-50 p-1 ring-1 ring-gray-200">
                                                {([false, true] as const).map((yes) => (
                                                    <button
                                                        key={String(yes)}
                                                        disabled={busy === key || on === yes || (yes && w.scripted === 0)}
                                                        onClick={() => void act(c, w.week, yes ? "commence" : "pause")}
                                                        className={`rounded-md px-3 py-1 text-xs font-medium ${on === yes ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-100"} disabled:cursor-default`}
                                                    >
                                                        {yes ? "Commence" : w.commencedAt ? "Paused" : "Off"}
                                                    </button>
                                                ))}
                                            </div>
                                            {busy === key ? (
                                                <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                                            ) : (
                                                w.commencedAt && (
                                                    <button onClick={() => void act(c, w.week, "reset")} className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700" title="Reset this week">
                                                        <RotateCcw className="h-3.5 w-3.5" />
                                                    </button>
                                                )
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
