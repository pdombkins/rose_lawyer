"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Trophy } from "lucide-react";
import { scorecardGetLeaderboard, type ScorecardLeaderboard } from "@/app/lib/roseApi";

const CASE = "ostrel";
const MEDAL = ["🥇", "🥈", "🥉"];

function shortGroup(name: string): string {
    const m = name.match(/Group\s+([A-Z])/i);
    return m ? `Group ${m[1].toUpperCase()}` : name;
}

export default function LeaderboardPage() {
    const [data, setData] = useState<ScorecardLeaderboard | null>(null);
    const [loading, setLoading] = useState(true);

    const load = useCallback(() => {
        scorecardGetLeaderboard(CASE)
            .then(setData)
            .finally(() => setLoading(false));
    }, []);
    useEffect(() => {
        void load();
    }, [load]);
    const refresh = () => {
        setLoading(true);
        load();
    };

    const top = data?.rows[0]?.total ?? 0;

    return (
        <div className="p-6">
            <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Trophy className="h-6 w-6 text-amber-500" />
                    <div>
                        <h1 className="text-xl font-semibold text-gray-900">Leaderboard — Ostrel AI</h1>
                        <p className="text-sm text-gray-500">Total points across the term{data ? ` · out of ${data.maxTotal}` : ""}.</p>
                    </div>
                </div>
                <button
                    onClick={refresh}
                    className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                    <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
                </button>
            </div>

            {loading || !data ? (
                <div className="flex h-40 items-center justify-center text-gray-400">
                    <RefreshCw className="h-5 w-5 animate-spin" />
                </div>
            ) : (
                <div className="space-y-2">
                    {data.rows.map((r, i) => (
                        <div key={r.group.id} className="rounded-lg border border-gray-200 p-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <span className="w-8 text-center text-lg">{MEDAL[i] ?? <span className="text-gray-400">{i + 1}</span>}</span>
                                    <span className="font-medium text-gray-900">{shortGroup(r.group.name)}</span>
                                </div>
                                <span className="text-lg font-semibold text-gray-900">{r.total}</span>
                            </div>
                            <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
                                <div
                                    className="h-full rounded-full bg-amber-400"
                                    style={{ width: top > 0 ? `${Math.round((r.total / top) * 100)}%` : "0%" }}
                                />
                            </div>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                                {data.weeks.map((w) => (
                                    <span
                                        key={w}
                                        className="rounded bg-gray-50 px-1.5 py-0.5 text-xs text-gray-500"
                                        title={`Week ${w}`}
                                    >
                                        W{w}: <span className="font-medium text-gray-700">{r.byWeek[w] ?? 0}</span>
                                    </span>
                                ))}
                            </div>
                        </div>
                    ))}
                    {data.rows.length === 0 && (
                        <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-400">
                            No groups mapped yet.
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
