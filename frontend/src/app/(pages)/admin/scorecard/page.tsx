"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Sparkles, Maximize2, Minimize2, X } from "lucide-react";
import {
    scorecardWeeks,
    scorecardGetGrid,
    scorecardRecompute,
    scorecardGrade,
    scorecardSetScore,
    type ScorecardWeek,
    type ScorecardGrid,
    type ScorecardCell,
    type ScorecardGridActivity,
} from "@/app/lib/roseApi";

const CASE = "ostrel";

function shortGroup(name: string): string {
    const m = name.match(/Group\s+([A-Z])/i);
    return m ? `Group ${m[1].toUpperCase()}` : name;
}

function cellSource(c: ScorecardCell): "manual" | "ai" | "auto" | "none" {
    if (c.manual_points !== null && c.manual_points !== undefined) return "manual";
    if (c.ai_points !== null && c.ai_points !== undefined) return "ai";
    if (c.auto_points > 0) return "auto";
    return "none";
}

const SRC_STYLE: Record<string, string> = {
    manual: "bg-violet-50 text-violet-700 ring-violet-600/20",
    ai: "bg-sky-50 text-sky-700 ring-sky-600/20",
    auto: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    none: "bg-gray-50 text-gray-400 ring-gray-300/40",
};

export default function AdminScorecardPage() {
    const [weeks, setWeeks] = useState<ScorecardWeek[]>([]);
    const [week, setWeek] = useState<number | null>(null);
    const [grid, setGrid] = useState<ScorecardGrid | null>(null);
    const [loading, setLoading] = useState(false);
    const [busy, setBusy] = useState<string | null>(null);
    const [present, setPresent] = useState(false);
    const [sel, setSel] = useState<{ activity: ScorecardGridActivity; groupId: string; groupName: string; cell: ScorecardCell } | null>(null);

    useEffect(() => {
        scorecardWeeks(CASE).then((r) => {
            setWeeks(r.weeks);
            if (r.weeks.length) setWeek(r.weeks[0].week);
        });
    }, []);

    const load = useCallback(async (w: number) => {
        setLoading(true);
        try {
            setGrid(await scorecardGetGrid(CASE, w));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (week) void load(week);
    }, [week, load]);

    const recompute = async () => {
        if (!week) return;
        setBusy("recompute");
        try {
            await scorecardRecompute(CASE, week);
            await load(week);
        } finally {
            setBusy(null);
        }
    };
    const gradeWeek = async () => {
        if (!week) return;
        setBusy("grade");
        try {
            await scorecardGrade({ case_id: CASE, week });
            await load(week);
        } finally {
            setBusy(null);
        }
    };

    const refreshSelected = (g: ScorecardGrid) => {
        if (!sel) return;
        const row = g.groups.find((r) => r.group.id === sel.groupId);
        const cell = row?.activities.find((c) => c.key === sel.activity.key);
        if (cell) setSel({ ...sel, cell });
    };

    return (
        <div className={present ? "fixed inset-0 z-50 overflow-auto bg-white p-8" : "p-6"}>
            <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-semibold text-gray-900">Scorecard — Ostrel AI</h1>
                    <p className="text-sm text-gray-500">
                        Group performance per activity. Green = auto-scored, blue = AI-graded, purple = your override.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={recompute}
                        disabled={busy !== null || !week}
                        className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                        <RefreshCw className={`h-4 w-4 ${busy === "recompute" ? "animate-spin" : ""}`} /> Recompute
                    </button>
                    <button
                        onClick={gradeWeek}
                        disabled={busy !== null || !week}
                        className="inline-flex items-center gap-1.5 rounded-md border border-sky-300 bg-sky-50 px-3 py-1.5 text-sm font-medium text-sky-700 hover:bg-sky-100 disabled:opacity-50"
                    >
                        <Sparkles className={`h-4 w-4 ${busy === "grade" ? "animate-pulse" : ""}`} /> AI-grade evidence
                    </button>
                    <button
                        onClick={() => setPresent((p) => !p)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        {present ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                        {present ? "Exit" : "Present"}
                    </button>
                </div>
            </div>

            <div className="mb-4 flex flex-wrap gap-1.5">
                {weeks.map((w) => (
                    <button
                        key={w.week}
                        onClick={() => setWeek(w.week)}
                        className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                            week === w.week ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                    >
                        {w.label ?? `Week ${w.week}`}
                    </button>
                ))}
            </div>

            {loading || !grid ? (
                <div className="flex h-40 items-center justify-center text-gray-400">
                    <RefreshCw className="h-5 w-5 animate-spin" />
                </div>
            ) : (
                <div className="overflow-x-auto rounded-lg border border-gray-200">
                    <table className="min-w-full border-collapse text-sm">
                        <thead>
                            <tr className="bg-gray-50">
                                <th className="sticky left-0 z-10 bg-gray-50 px-3 py-2 text-left font-medium text-gray-600">
                                    Activity
                                </th>
                                {grid.groups.map((r) => (
                                    <th key={r.group.id} className="px-3 py-2 text-center font-medium text-gray-700">
                                        {shortGroup(r.group.name)}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {grid.activities.map((a) => (
                                <tr key={a.key} className="border-t border-gray-100">
                                    <td className="sticky left-0 z-10 max-w-xs bg-white px-3 py-2 text-left text-gray-800">
                                        <span className="font-medium">{a.label}</span>
                                        <span className="ml-1 text-xs text-gray-400">/{a.max}</span>
                                    </td>
                                    {grid.groups.map((r) => {
                                        const cell = r.activities.find((c) => c.key === a.key);
                                        if (!cell) return <td key={r.group.id} className="px-3 py-2" />;
                                        const src = cellSource(cell);
                                        return (
                                            <td key={r.group.id} className="px-2 py-1.5 text-center">
                                                <button
                                                    onClick={() =>
                                                        setSel({ activity: a, groupId: r.group.id, groupName: r.group.name, cell })
                                                    }
                                                    className={`inline-flex min-w-[2.75rem] items-center justify-center rounded-md px-2 py-1 text-sm font-semibold ring-1 ring-inset ${SRC_STYLE[src]} hover:brightness-95`}
                                                    title={cell.ai_reasoning ?? ""}
                                                >
                                                    {cell.final_points}
                                                </button>
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                            <tr className="border-t-2 border-gray-300 bg-gray-50 font-semibold">
                                <td className="sticky left-0 z-10 bg-gray-50 px-3 py-2 text-gray-700">
                                    Total <span className="text-xs font-normal text-gray-400">/{grid.maxPerGroup}</span>
                                </td>
                                {grid.groups.map((r) => (
                                    <td key={r.group.id} className="px-3 py-2 text-center text-gray-900">
                                        {r.total}
                                    </td>
                                ))}
                            </tr>
                        </tbody>
                    </table>
                </div>
            )}

            {sel && (
                <CellPanel
                    sel={sel}
                    week={week!}
                    onClose={() => setSel(null)}
                    onChanged={async () => {
                        if (week) {
                            const g = await scorecardGetGrid(CASE, week);
                            setGrid(g);
                            refreshSelected(g);
                        }
                    }}
                />
            )}
        </div>
    );
}

function CellPanel({
    sel,
    week,
    onClose,
    onChanged,
}: {
    sel: { activity: ScorecardGridActivity; groupId: string; groupName: string; cell: ScorecardCell };
    week: number;
    onClose: () => void;
    onChanged: () => Promise<void>;
}) {
    const { activity, cell } = sel;
    const [manual, setManual] = useState<string>(cell.manual_points?.toString() ?? "");
    const [note, setNote] = useState<string>(cell.manual_note ?? "");
    const [saving, setSaving] = useState(false);
    const [grading, setGrading] = useState(false);

    useEffect(() => {
        setManual(cell.manual_points?.toString() ?? "");
        setNote(cell.manual_note ?? "");
    }, [cell]);

    const save = async () => {
        setSaving(true);
        try {
            await scorecardSetScore({
                case_id: CASE,
                group_id: sel.groupId,
                week,
                activity_key: activity.key,
                manual_points: manual.trim() === "" ? null : Number(manual),
                manual_note: note,
            });
            await onChanged();
        } finally {
            setSaving(false);
        }
    };
    const grade = async () => {
        setGrading(true);
        try {
            await scorecardGrade({ case_id: CASE, week, group_id: sel.groupId, activity_key: activity.key });
            await onChanged();
        } finally {
            setGrading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/30 sm:items-center" onClick={onClose}>
            <div
                className="max-h-[85vh] w-full max-w-lg overflow-auto rounded-t-xl bg-white p-5 shadow-xl sm:rounded-xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="mb-3 flex items-start justify-between">
                    <div>
                        <div className="text-xs font-medium uppercase tracking-wide text-gray-400">{shortGroup(sel.groupName)}</div>
                        <h3 className="text-base font-semibold text-gray-900">{activity.label}</h3>
                    </div>
                    <button onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100">
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {activity.criteria && (
                    <p className="mb-3 rounded-md bg-gray-50 p-2 text-xs text-gray-600">{activity.criteria}</p>
                )}

                <div className="mb-3 grid grid-cols-3 gap-2 text-center text-sm">
                    <div className="rounded-md bg-emerald-50 py-2">
                        <div className="text-xs text-emerald-600">Auto</div>
                        <div className="font-semibold text-emerald-700">{cell.auto_points}</div>
                    </div>
                    <div className="rounded-md bg-sky-50 py-2">
                        <div className="text-xs text-sky-600">AI</div>
                        <div className="font-semibold text-sky-700">{cell.ai_points ?? "—"}</div>
                    </div>
                    <div className="rounded-md bg-violet-50 py-2">
                        <div className="text-xs text-violet-600">Final</div>
                        <div className="font-semibold text-violet-700">
                            {cell.final_points}
                            <span className="text-xs font-normal text-gray-400">/{activity.max}</span>
                        </div>
                    </div>
                </div>

                {cell.ai_reasoning && (
                    <div className="mb-3">
                        <div className="mb-1 text-xs font-medium text-gray-500">AI reasoning</div>
                        <p className="rounded-md border border-sky-100 bg-sky-50/50 p-2 text-sm text-gray-700">{cell.ai_reasoning}</p>
                    </div>
                )}

                {cell.evidence.length > 0 && (
                    <div className="mb-3">
                        <div className="mb-1 text-xs font-medium text-gray-500">Evidence ({cell.evidence.length})</div>
                        <ul className="space-y-1 text-sm text-gray-600">
                            {cell.evidence.map((e) => (
                                <li key={e.id} className="truncate rounded border border-gray-100 bg-gray-50 px-2 py-1">
                                    {e.kind === "photo" ? "🖼 " : "📝 "}
                                    {e.file_name ?? (e.transcript_text ? e.transcript_text.slice(0, 80) + "…" : e.kind)}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                <div className="mb-3 flex items-end gap-2">
                    <label className="flex-1 text-sm">
                        <span className="mb-1 block text-xs font-medium text-gray-500">Your score (override)</span>
                        <input
                            type="number"
                            min={0}
                            max={activity.max}
                            value={manual}
                            onChange={(e) => setManual(e.target.value)}
                            placeholder={`0–${activity.max}`}
                            className="w-full rounded-md border border-gray-300 px-2 py-1.5"
                        />
                    </label>
                    <button
                        onClick={grade}
                        disabled={grading}
                        className="inline-flex items-center gap-1.5 rounded-md border border-sky-300 bg-sky-50 px-3 py-2 text-sm font-medium text-sky-700 hover:bg-sky-100 disabled:opacity-50"
                    >
                        <Sparkles className={`h-4 w-4 ${grading ? "animate-pulse" : ""}`} /> AI-grade
                    </button>
                </div>
                <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Note (optional)"
                    rows={2}
                    className="mb-3 w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm"
                />
                <div className="flex justify-end gap-2">
                    <button onClick={onClose} className="rounded-md px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100">
                        Close
                    </button>
                    <button
                        onClick={save}
                        disabled={saving}
                        className="rounded-md bg-gray-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                    >
                        {saving ? "Saving…" : "Save override"}
                    </button>
                </div>
            </div>
        </div>
    );
}
