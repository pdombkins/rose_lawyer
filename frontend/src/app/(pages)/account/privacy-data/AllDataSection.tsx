"use client";

/**
 * M04 — export and delete every feature's data. Self-contained: its own
 * confirmations and two-factor retry, so the older sections are untouched.
 */

import { useEffect, useState } from "react";
import { Download, Trash2 } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { ConfirmPopup } from "@/app/components/popups/ConfirmPopup";
import {
    MfaVerificationPopup,
    needsMfaVerification,
} from "@/app/components/popups/MfaVerificationPopup";
import {
    deleteAllUserData,
    deleteFeatureData,
    exportAllData,
    exportFeatureData,
    getDataSummary,
    isMfaRequiredError,
    type DataSummary,
} from "@/app/lib/roseApi";
import {
    accountGlassDangerOutlineButtonClassName,
    accountGlassPrimaryButtonClassName,
} from "../accountStyles";
import { AccountSection } from "../AccountSection";

type ExportKey = "all" | "projects" | "library" | "knowledge" | "workflows";
type DeleteKey = "library" | "knowledge" | "workflows" | "agent-runs" | "ks-time" | "everything";
type Action = { kind: "export"; key: ExportKey } | { kind: "delete"; key: DeleteKey };

const EXPORTS: { key: ExportKey; label: string; help: string }[] = [
    { key: "all", label: "Export all data", help: "One ZIP covering every feature: account, chats, projects, Library, tabular reviews, agent runs, verification reports, playbooks, clauses, workflows, notifications, Kendry & Slate entries you recorded, and your audit trail. Document links inside last 24 hours. Secrets are never included." },
    { key: "projects", label: "Export projects", help: "Projects you own, their members, folders, lists, and every document version with its SHA-256 hash." },
    { key: "library", label: "Export Library", help: "Your Library folders and documents." },
    { key: "knowledge", label: "Export playbooks & clauses", help: "Your playbooks with their rules, your clauses and knowledge-base entries." },
    { key: "workflows", label: "Export workflows", help: "Workflows you own and who they are shared with." },
];

export function AllDataSection() {
    const [summary, setSummary] = useState<DataSummary | null>(null);
    const [busy, setBusy] = useState<string | null>(null);
    const [confirm, setConfirm] = useState<DeleteKey | null>(null);
    const [mfaRetry, setMfaRetry] = useState<Action | null>(null);
    const [message, setMessage] = useState<string | null>(null);

    const refresh = () => void getDataSummary().then(setSummary).catch(() => setSummary(null));
    useEffect(refresh, []);

    const c = summary?.counts ?? {};
    const locked = !!summary?.instructor;

    const DELETES: { key: DeleteKey; label: string; help: string; confirm: string }[] = [
        { key: "library", label: "Delete all Library documents", help: `${c.library_documents ?? 0} documents and your Library folders.`, confirm: `This permanently deletes ${c.library_documents ?? 0} Library documents, their files and your Library folders. Documents your instructor shared with your class are not affected.` },
        { key: "knowledge", label: "Delete all playbooks & clauses", help: `${c.playbooks ?? 0} playbooks and ${c.clauses ?? 0} clauses you created.`, confirm: `This permanently deletes ${c.playbooks ?? 0} playbooks (with their rules), ${c.clauses ?? 0} clauses and your knowledge-base entries. Playbooks and clauses shared with your class are kept.` },
        { key: "workflows", label: "Delete all workflows", help: `${c.workflows ?? 0} workflows you own.`, confirm: `This permanently deletes ${c.workflows ?? 0} workflows you own. Class workflows shared with you are kept.` },
        { key: "agent-runs", label: "Delete all agent runs", help: `${c.agent_runs ?? 0} run${c.agent_runs === 1 ? "" : "s"} and ${c.verification_reports ?? 0} verification reports.`, confirm: `This permanently deletes ${c.agent_runs ?? 0} agent runs (with their steps, reviews and reports) and ${c.verification_reports ?? 0} verification reports.` },
        { key: "ks-time", label: "Delete my Kendry & Slate time entries", help: `${c.ks_time_entries ?? 0} entries you recorded, across ${c.ks_time_matters ?? 0} matters.`, confirm: `This permanently deletes the ${c.ks_time_entries ?? 0} time entries you recorded, across ${c.ks_time_matters ?? 0} matters, and the matter fees recalculate. Entries other people recorded, and the case study's original entries, are kept. Tasks are kept because others may have time recorded against them.` },
        { key: "everything", label: "Delete all data", help: "Everything above, plus your chats, projects, tabular reviews and notifications. Your account stays.", confirm: `This permanently deletes all your chats, ${c.projects ?? 0} projects, ${c.tabular_reviews ?? 0} tabular reviews, your Library, playbooks, clauses, workflows, agent runs, notifications, and the ${c.ks_time_entries ?? 0} Kendry & Slate time entries you recorded across ${c.ks_time_matters ?? 0} matters. Your account stays. Content shared with your class is kept.` },
    ];

    const download = (blob: Blob, name: string) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const run = async (action: Action) => {
        const id = `${action.kind}:${action.key}`;
        setBusy(id);
        setMessage(null);
        try {
            if (await needsMfaVerification()) {
                setMfaRetry(action);
                return;
            }
            if (action.kind === "export") {
                const { blob, filename } =
                    action.key === "all" ? await exportAllData() : await exportFeatureData(action.key);
                download(blob, filename ?? (action.key === "all" ? "rose-data-export.zip" : `rose-${action.key}-export.json`));
            } else {
                if (action.key === "everything") {
                    await deleteAllUserData();
                    setMessage("All your data has been deleted. Your account remains.");
                } else {
                    const { deleted } = await deleteFeatureData(action.key);
                    setMessage(`Deleted ${deleted} item${deleted === 1 ? "" : "s"}.`);
                }
                refresh();
            }
        } catch (error) {
            if (isMfaRequiredError(error)) {
                setMfaRetry(action);
                return;
            }
            setMessage(error instanceof Error ? error.message : "That didn't work. Please try again.");
        } finally {
            setBusy(null);
            setConfirm(null);
        }
    };

    return (
        <>
            <section className="space-y-3">
                <h2 className="text-2xl font-medium font-serif text-gray-900">Export everything</h2>
                <AccountSection>
                    {EXPORTS.map((e, i) => (
                        <div key={e.key}>
                            {i > 0 && <div className="mx-4 h-px bg-gray-200" />}
                            <div className="flex flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
                                <div className="space-y-1">
                                    <p className="text-sm font-medium text-gray-900">{e.label}</p>
                                    <p className="text-sm text-gray-500">{e.help}</p>
                                </div>
                                <Button
                                    onClick={() => void run({ kind: "export", key: e.key })}
                                    disabled={!!busy}
                                    className={`h-9 w-full shrink-0 gap-1.5 sm:w-auto ${accountGlassPrimaryButtonClassName}`}
                                >
                                    <Download className="h-4 w-4 shrink-0" />
                                    {busy === `export:${e.key}` ? "Preparing…" : "Export"}
                                </Button>
                            </div>
                        </div>
                    ))}
                </AccountSection>
            </section>

            <section className="space-y-3">
                <h2 className="text-2xl font-medium font-serif text-gray-900">Delete everything else</h2>
                <AccountSection>
                    <p className="px-4 pt-4 text-sm text-gray-600">
                        Teaching content your instructor shares with your class, and records other people entered
                        (including the case study&apos;s original entries), are never deleted here. You can only read
                        them, and the rest of your class relies on them.
                    </p>
                    {locked && (
                        <p className="mx-4 mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
                            This account owns class teaching content, so bulk delete is turned off. Delete items one at a time instead.
                        </p>
                    )}
                    {DELETES.map((d) => (
                        <div key={d.key}>
                            <div className="mx-4 mt-4 h-px bg-gray-200" />
                            <div className="flex flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
                                <div className="space-y-1">
                                    <p className="text-sm font-medium text-gray-900">{d.label}</p>
                                    <p className="text-sm text-gray-500">{d.help}</p>
                                </div>
                                <Button
                                    variant="outline"
                                    onClick={() => setConfirm(d.key)}
                                    disabled={!!busy || locked}
                                    className={`h-9 w-full shrink-0 gap-1.5 sm:w-auto ${accountGlassDangerOutlineButtonClassName}`}
                                >
                                    <Trash2 className="h-4 w-4 shrink-0" />
                                    Delete
                                </Button>
                            </div>
                        </div>
                    ))}
                    {message && <p className="px-4 pb-4 text-sm text-gray-700">{message}</p>}
                </AccountSection>
            </section>

            <ConfirmPopup
                open={!!confirm}
                title={DELETES.find((d) => d.key === confirm)?.label + "?"}
                message={DELETES.find((d) => d.key === confirm)?.confirm}
                confirmLabel="Delete"
                confirmStatus={busy ? "loading" : "idle"}
                cancelLabel="Cancel"
                onCancel={() => { if (!busy) setConfirm(null); }}
                onConfirm={() => { if (confirm) void run({ kind: "delete", key: confirm }); }}
            />
            <MfaVerificationPopup
                open={!!mfaRetry}
                onCancel={() => setMfaRetry(null)}
                onVerified={() => {
                    const a = mfaRetry;
                    setMfaRetry(null);
                    if (a) void run(a);
                }}
                title="Two-factor verification required"
                message="This action is sensitive. Enter a code from your authenticator app to continue."
            />
        </>
    );
}
