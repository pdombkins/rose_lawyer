"use client";

/**
 * F5 (M06 Phase 2, stage 1) — Word documents rendered by the same engine
 * the backend edits with (@docx-editor.dev, pinned 2.37.0 to match
 * backend/src/lib/docxEditEngine.ts). Read-only: tracked changes show as Word
 * shows them; citations are painted and scrolled to; an edit opened from a
 * chat card is activated. Accept/Reject for that edit is offered in the
 * document when the caller supplies `onResolveEdit`.
 *
 * Default viewer (Peter, 21 Dec 2026). If the engine cannot open a file, or
 * fails while rendering it, the docx-preview viewer takes over with the same
 * props — so nothing a user could open before becomes unopenable.
 */

import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { docxModules } from "@/app/lib/docxReviewModule";
import { Loader2 } from "lucide-react";
import { DocxEditor, useOpenFailure } from "@docx-editor.dev/react";
import type { Editor } from "@docx-editor.dev/core/contracts/editor";
import { packagedFonts } from "@docx-editor.dev/fonts";
import "@docx-editor.dev/core/styles/editor.css";
import { useFetchDocxBytes } from "@/app/hooks/useFetchDocxBytes";
import { DocxView as DocxPreviewView } from "./DocxView";
import { findDocxQuote } from "./docxQuoteSelection";
import { PendingChangesBar, type PendingEdit } from "./PendingChangesBar";
import { replayDocEdit } from "./docxReplay";
import { sha256Hex, takeDocReplay } from "@/app/lib/docxReplayRegistry";
import { onDocumentChanged } from "@/app/lib/documentChanged";
import type { ComponentProps } from "react";

type Props = ComponentProps<typeof DocxPreviewView> & {
    /** Accept or reject the edit opened from a chat card (highlightEdit). */
    onResolveEdit?: (verb: "accept" | "reject") => void | Promise<void>;
};

const fonts = packagedFonts();
const BODY_PART = "/word/document.xml";
const CITATION_HIGHLIGHT = "citation";

/**
 * Anything the engine throws while rendering falls back to the docx-preview
 * viewer instead of taking the whole page down (21 Dec: a missing review
 * module crashed the project page).
 */
class EngineBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
    state = { failed: false };
    static getDerivedStateFromError() {
        return { failed: true };
    }
    componentDidCatch(error: unknown) {
        console.warn("[DocxEngineView] engine failed; using fallback viewer", error);
        this.props.onError();
    }
    render() {
        return this.state.failed ? null : this.props.children;
    }
}

function OpenFailureReporter({ onRefused }: { onRefused: () => void }) {
    const { failure } = useOpenFailure();
    useEffect(() => {
        if (failure) onRefused();
    }, [failure, onRefused]);
    return null;
}

export function DocxEngineView(props: Props) {
    const {
        documentId,
        versionId,
        refetchKey,
        onReady,
        highlightEdit,
        quotes,
        quoteFocusKey,
        warning,
        onWarningDismiss,
        initialScrollTop,
        onScrollChange,
        rounded = true,
        onResolveEdit,
    } = props;
    // The stored file changed in place (accept/reject/reversal): re-read it.
    const [localRefetch, setLocalRefetch] = useState(0);
    useEffect(
        () => onDocumentChanged((id) => {
            if (id === documentId) setLocalRefetch((n) => n + 1);
        }),
        [documentId],
    );
    const effectiveRefetch = (refetchKey ?? 0) * 10_000 + localRefetch;
    const { bytes, loading, error } = useFetchDocxBytes(documentId, versionId, effectiveRefetch);
    const [fallback, setFallback] = useState(false);
    const [editor, setEditor] = useState<Editor | null>(null);
    const [resolving, setResolving] = useState(false);
    const hostRef = useRef<HTMLDivElement>(null);
    const fallBack = useCallback(() => setFallback(true), []);

    // What the editor holds. It changes only on a real (re)load — not when
    // an assistant edit is replayed into the open document (F5 stage 2).
    const docKey = `${documentId}:${versionId ?? ""}:${effectiveRefetch}`;
    const [mounted, setMounted] = useState<{ key: string; doc: Uint8Array; mountId: number } | null>(null);
    const [editMode, setEditMode] = useState<"view" | "edit">("view");
    const loadedSha = useRef<string | null>(null);
    const replaying = useRef(false);
    const bytesAtKeyChange = useRef<ArrayBuffer | null>(null);
    const lastKey = useRef<string | null>(null);
    if (lastKey.current !== docKey) {
        // Bytes held when the key changed are the OLD file's: never mount them
        // under the new key.
        bytesAtKeyChange.current = lastKey.current === null ? null : bytes;
        lastKey.current = docKey;
    }

    useEffect(() => {
        if (mounted?.key === docKey || replaying.current) return;
        const remount = (fresh: ArrayBuffer) => {
            loadedSha.current = null;
            setEditor(null);
            setFallback(false);
            setMounted((prev) => ({ key: docKey, doc: new Uint8Array(fresh), mountId: (prev?.mountId ?? 0) + 1 }));
            void sha256Hex(fresh).then((h) => {
                loadedSha.current = h;
            });
        };
        // An assistant edit to the file this viewer has open: apply it in
        // place — no reload, scroll and selection kept. Any doubt: reload.
        const replay = versionId ? takeDocReplay(versionId) : null;
        if (editor && mounted && replay && loadedSha.current === replay.base_sha256) {
            replaying.current = true;
            void (async () => {
                let ok = false;
                try {
                    setEditMode("edit");
                    for (let i = 0; i < 30 && editor.snapshot().editingMode === "viewing"; i++) {
                        await new Promise((r) => setTimeout(r, 16));
                    }
                    ok = editor.snapshot().editingMode !== "viewing" &&
                        (await replayDocEdit(editor, replay as never, replay.revision_ids ?? []));
                } catch {
                    ok = false;
                } finally {
                    setEditMode("view");
                    replaying.current = false;
                }
                if (ok) {
                    loadedSha.current = replay.result_sha256;
                    setMounted((prev) => (prev ? { ...prev, key: docKey } : prev));
                } else if (bytes && bytes !== bytesAtKeyChange.current) {
                    remount(bytes);
                } else {
                    setMounted(null);
                }
            })();
            return;
        }
        if (bytes && bytes !== bytesAtKeyChange.current) remount(bytes);
    }, [docKey, bytes, editor, mounted, versionId]);
    const document = mounted?.doc ?? null;

    // Citation quotes: paint the first that can be found and scroll to it.
    const quoteKey = (quotes ?? []).map((q) => q.quote).join("||");
    useEffect(() => {
        if (!editor) return;
        editor.clearHighlights(CITATION_HIGHLIGHT);
        for (const q of quotes ?? []) {
            const match = findDocxQuote(editor, q.quote);
            if (!match) continue;
            const painted = editor.setHighlights(CITATION_HIGHLIGHT, match.ranges, {
                color: "rgba(250, 204, 21, 0.45)",
            }).applied > 0;
            if (painted) {
                editor.scrollToBlock(match.start.blockId, { block: "center" });
                break;
            }
        }
    }, [editor, quoteKey, quoteFocusKey]); // eslint-disable-line react-hooks/exhaustive-deps

    // A tracked change opened from a chat card: activate and reveal it.
    const editKey = highlightEdit?.key ?? null;
    useEffect(() => {
        if (!editor || !highlightEdit) return;
        const ids = [highlightEdit.ins_w_id, highlightEdit.del_w_id].filter((v): v is string => !!v);
        const items = editor.getReviewItems({ placement: false });
        const match = items.find(
            (item) =>
                item.kind === "revision" &&
                item.item.ranges.some((r) => r.partName === BODY_PART) &&
                item.item.addresses.some((a) => ids.includes(a.id)),
        );
        if (match) {
            editor.setActiveReviewItem(match.key, { reveal: "center" });
            return;
        }
        // No ids (older edits): fall back to the inserted or deleted text.
        const text = highlightEdit.inserted_text || highlightEdit.deleted_text;
        const found = text ? findDocxQuote(editor, text) : null;
        if (found) editor.scrollToBlock(found.start.blockId, { block: "center" });
    }, [editor, editKey]); // eslint-disable-line react-hooks/exhaustive-deps

    // Scroll position: restore once, report changes.
    const onScrollRef = useRef(onScrollChange);
    useEffect(() => {
        onScrollRef.current = onScrollChange;
    }, [onScrollChange]);
    useEffect(() => {
        if (!editor) return;
        const el = hostRef.current?.querySelector<HTMLElement>(".docx-editor__scroll-container");
        if (!el) return;
        if (typeof initialScrollTop === "number") el.scrollTop = initialScrollTop;
        let scheduled = false;
        const onScroll = () => {
            if (scheduled) return;
            scheduled = true;
            requestAnimationFrame(() => {
                scheduled = false;
                onScrollRef.current?.(el.scrollTop);
            });
        };
        el.addEventListener("scroll", onScroll, { passive: true });
        return () => el.removeEventListener("scroll", onScroll);
    }, [editor]); // eslint-disable-line react-hooks/exhaustive-deps

    // Pending changes: reveal one in the document.
    const viewPending = (edit: PendingEdit) => {
        if (!editor) return;
        const ids = [...(edit.w_ids ?? []), edit.ins_w_id, edit.del_w_id].filter((v): v is string => !!v);
        const match = editor
            .getReviewItems({ placement: false })
            .find((item) => item.kind === "revision" && item.item.addresses.some((a) => ids.includes(a.id)));
        if (match) {
            editor.setActiveReviewItem(match.key, { reveal: "center" });
            return;
        }
        const text = edit.inserted_text || edit.deleted_text;
        const found = text ? findDocxQuote(editor, text) : null;
        if (found) editor.scrollToBlock(found.start.blockId, { block: "center" });
    };

    if (fallback)
        return (
            <div className="flex min-h-0 flex-1 flex-col">
                <PendingChangesBar documentId={documentId} />
                <DocxPreviewView {...props} />
            </div>
        );

    return (
        <div
            ref={hostRef}
            data-docx-renderer="engine"
            className={`relative flex flex-1 flex-col overflow-hidden bg-gray-100 ${rounded ? "rounded-lg" : ""}`}
        >
            <PendingChangesBar documentId={documentId} onView={viewPending} />
            {warning && (
                <div className="absolute top-2 left-2 z-10 flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-xs text-amber-800 shadow-sm">
                    <span>{warning}</span>
                    <button type="button" onClick={() => onWarningDismiss?.()} className="text-amber-600 hover:text-amber-900" aria-label="Dismiss warning">
                        ×
                    </button>
                </div>
            )}
            {highlightEdit && onResolveEdit && editor && (
                <div className="absolute right-3 top-3 z-10 flex items-center gap-1 rounded-lg border border-gray-200 bg-white/95 p-1 shadow-md">
                    <span className="px-1.5 text-xs text-gray-600">This change:</span>
                    {(["accept", "reject"] as const).map((verb) => (
                        <button
                            key={verb}
                            type="button"
                            disabled={resolving}
                            onClick={() => {
                                setResolving(true);
                                void Promise.resolve(onResolveEdit(verb)).finally(() => setResolving(false));
                            }}
                            className={`rounded-md px-2 py-1 text-xs font-medium disabled:opacity-40 ${verb === "accept" ? "bg-gray-900 text-white" : "text-gray-700 hover:bg-gray-100"}`}
                        >
                            {verb === "accept" ? "Accept" : "Reject"}
                        </button>
                    ))}
                </div>
            )}
            {loading && !document && (
                <div className="flex h-full items-center justify-center">
                    <Loader2 className="h-7 w-7 animate-spin text-gray-400" />
                </div>
            )}
            {error && (
                <div className="flex h-full items-center justify-center">
                    <p className="text-sm text-red-500">{error}</p>
                </div>
            )}
            {document && (
                <EngineBoundary key={mounted?.mountId ?? 0} onError={fallBack}>
                <DocxEditor
                    key={mounted?.mountId ?? 0}
                    document={document}
                    fonts={fonts}
                    mode={editMode}
                    // Legal review: show insertions AND struck-through deletions
                    // (the default "simple markup" hides deletions).
                    reviewDisplayMode="all-markup"
                    modules={docxModules}
                    chrome={false}
                    menu={false}
                    rulers={false}
                    navigation={false}
                    contextMenu={false}
                    openFailure={false}
                    className="min-h-0 flex-1 overflow-auto"
                    zoomMode={{ type: "fit", fit: "pageWidth", minZoom: 0.1, maxZoom: 1 }}
                    onReady={(ed) => {
                        if (ed.snapshot().parseError) {
                            fallBack();
                            return;
                        }
                        if (ed.snapshot().reviewPaneOpen) ed.exec({ type: "toggleReviewPane" });
                        ed.on("error", fallBack);
                        setEditor(ed);
                        onReady?.();
                    }}
                >
                    <OpenFailureReporter onRefused={fallBack} />
                </DocxEditor>
                </EngineBoundary>
            )}
        </div>
    );
}
