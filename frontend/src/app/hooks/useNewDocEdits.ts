"use client";

/**
 * F5 stage 2 — call `onEdit` once for each assistant document edit that
 * arrives after the chat is open (not for edits already in its history), so
 * a page can move an open document to the new version. With the Word engine
 * viewer that move applies the edit in place (replay); otherwise it reloads.
 */

import { useEffect, useRef } from "react";

type EditEvent = { type: string; document_id?: string; version_id?: string; error?: string; isStreaming?: boolean };
type MessageLike = { events?: unknown[] | null };

export function useNewDocEdits(
    messages: MessageLike[],
    onEdit: (edit: { documentId: string; versionId: string }) => void,
) {
    const seen = useRef<Set<string> | null>(null);
    const onEditRef = useRef(onEdit);
    useEffect(() => {
        onEditRef.current = onEdit;
    }, [onEdit]);
    useEffect(() => {
        // History loads after mount: wait for it before deciding what is new.
        if (seen.current === null && messages.length === 0) return;
        const edits: { documentId: string; versionId: string }[] = [];
        for (const m of messages) {
            for (const raw of m.events ?? []) {
                const e = raw as EditEvent;
                if (e?.type !== "doc_edited" || e.error || !e.document_id || !e.version_id) continue;
                edits.push({ documentId: e.document_id, versionId: e.version_id });
            }
        }
        if (seen.current === null) {
            // First pass: the chat's history. Remember it; act on nothing.
            seen.current = new Set(edits.map((e) => e.versionId));
            return;
        }
        for (const edit of edits) {
            if (seen.current.has(edit.versionId)) continue;
            seen.current.add(edit.versionId);
            onEditRef.current(edit);
        }
    }, [messages]);
}
