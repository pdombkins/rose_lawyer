"use client";

/**
 * Every undecided change to a Word document, wherever it is opened — not
 * only from the chat card that made it. Assistant changes: Accept / Reject
 * (reject leaves the reviewer's tracked reversal). Reversals: Accept
 * reversal / Keep assistant wording.
 */

import { useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { supabase } from "@/app/lib/supabase";
import { notifyDocumentChanged, onDocumentChanged } from "@/app/lib/documentChanged";

export type PendingEdit = {
    id: string;
    op: string | null;
    deleted_text: string | null;
    inserted_text: string | null;
    del_w_id: string | null;
    ins_w_id: string | null;
    w_ids: string[] | null;
    reverses_edit_id: string | null;
};

const apiBase = () => process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3001";

async function authHeaders(): Promise<Record<string, string>> {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};
}

export function PendingChangesBar({
    documentId,
    onView,
}: {
    documentId: string;
    onView?: (edit: PendingEdit) => void;
}) {
    const [edits, setEdits] = useState<PendingEdit[]>([]);
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        try {
            const resp = await fetch(`${apiBase()}/single-documents/${documentId}/pending-edits`, { headers: await authHeaders() });
            if (!resp.ok) return;
            const data = (await resp.json()) as { edits?: PendingEdit[] };
            setEdits(data.edits ?? []);
        } catch {
            /* the list is a convenience; the document still shows */
        }
    }, [documentId]);

    useEffect(() => {
        void load();
        return onDocumentChanged((id) => {
            if (id === documentId) void load();
        });
    }, [documentId, load]);

    const decide = async (edit: PendingEdit, verb: "accept" | "reject") => {
        setBusy(edit.id);
        setError(null);
        try {
            const resp = await fetch(`${apiBase()}/single-documents/${documentId}/edits/${edit.id}/${verb}`, {
                method: "POST",
                headers: await authHeaders(),
            });
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            notifyDocumentChanged(documentId);
        } catch {
            setError("Couldn't save that decision — try again.");
        } finally {
            setBusy(null);
        }
    };

    if (!edits.length) return null;

    return (
        <div className="shrink-0 border-b border-gray-200 bg-white/90 px-3 py-1.5 text-xs">
            <button type="button" onClick={() => setOpen((v) => !v)} className="flex items-center gap-1 font-medium text-gray-700">
                {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                {edits.length} pending change{edits.length === 1 ? "" : "s"}
            </button>
            {open && (
                <ul className="mt-1.5 max-h-56 space-y-1.5 overflow-y-auto pb-1">
                    {edits.map((e) => {
                        const isReversal = e.op === "reversal";
                        return (
                            <li key={e.id} className="rounded-md border border-gray-200 bg-gray-50/70 p-2">
                                <p className="mb-0.5 text-[11px] text-gray-500">
                                    {isReversal ? "Reviewer's reversal" : e.op === "insert_paragraph" ? "Assistant — new paragraph" : e.op === "delete_paragraph" ? "Assistant — deleted paragraph" : e.op === "format" ? "Assistant — formatting" : "Assistant"}
                                </p>
                                <p className="font-serif text-[13px] leading-snug">
                                    {e.inserted_text && <span className="text-green-700">{e.inserted_text.length > 160 ? `${e.inserted_text.slice(0, 160)}…` : e.inserted_text}</span>}
                                    {e.inserted_text && e.deleted_text ? " " : ""}
                                    {e.deleted_text && <span className="text-red-600 line-through">{e.deleted_text.length > 160 ? `${e.deleted_text.slice(0, 160)}…` : e.deleted_text}</span>}
                                </p>
                                <div className="mt-1.5 flex gap-1.5">
                                    <button type="button" disabled={!!busy} onClick={() => void decide(e, "accept")} className="rounded bg-gray-900 px-2 py-0.5 text-white disabled:opacity-40">
                                        {isReversal ? "Accept reversal" : "Accept"}
                                    </button>
                                    <button type="button" disabled={!!busy} onClick={() => void decide(e, "reject")} className="rounded border border-gray-300 px-2 py-0.5 text-gray-700 disabled:opacity-40">
                                        {isReversal ? "Keep assistant wording" : "Reject"}
                                    </button>
                                    {onView && (
                                        <button type="button" onClick={() => onView(e)} className="ml-auto rounded px-2 py-0.5 text-blue-700 hover:bg-blue-50">
                                            View
                                        </button>
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
            {error && <p className="mt-1 text-red-600">{error}</p>}
        </div>
    );
}
