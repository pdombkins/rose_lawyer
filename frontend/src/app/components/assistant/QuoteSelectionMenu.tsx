"use client";

/**
 * M13 — select text in an assistant response to Copy it, Ask about it, or
 * add a note and ask. Watches selections inside `containerRef` that fall
 * within an element marked data-quote-source.
 */

import { useEffect, useRef, useState, type RefObject } from "react";
import { Copy, MessageSquareQuote, StickyNote } from "lucide-react";

type Props = {
    containerRef: RefObject<HTMLElement | null>;
    onQuote: (text: string, note?: string) => void;
    /** Label for the plain "Ask" action. */
    askLabel?: string;
};

export function QuoteSelectionMenu({ containerRef, onQuote, askLabel = "Ask" }: Props) {
    const [menu, setMenu] = useState<{ x: number; y: number; text: string } | null>(null);
    const [noting, setNoting] = useState(false);
    const [note, setNote] = useState("");
    const menuRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const onUp = (e: MouseEvent | KeyboardEvent) => {
            if (menuRef.current?.contains(e.target as Node)) return;
            setTimeout(() => {
                const sel = window.getSelection();
                const text = sel?.toString().trim() ?? "";
                const container = containerRef.current;
                if (!sel || !text || !container || sel.rangeCount === 0) {
                    setMenu(null);
                    setNoting(false);
                    return;
                }
                const range = sel.getRangeAt(0);
                const node = range.commonAncestorContainer;
                const el = node.nodeType === 1 ? (node as Element) : node.parentElement;
                if (!el || !container.contains(el) || !el.closest("[data-quote-source]")) {
                    setMenu(null);
                    return;
                }
                const rect = range.getBoundingClientRect();
                setMenu({ x: rect.left + rect.width / 2, y: rect.top, text: text.slice(0, 4000) });
                setNoting(false);
                setNote("");
            }, 0);
        };
        document.addEventListener("mouseup", onUp);
        document.addEventListener("keyup", onUp);
        return () => {
            document.removeEventListener("mouseup", onUp);
            document.removeEventListener("keyup", onUp);
        };
    }, [containerRef]);

    if (!menu) return null;
    const close = () => {
        setMenu(null);
        setNoting(false);
        window.getSelection()?.removeAllRanges();
    };
    const btn = "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-gray-700 hover:bg-gray-100";

    return (
        <div
            ref={menuRef}
            style={{ left: menu.x, top: Math.max(menu.y - 8, 8) }}
            className="fixed z-50 -translate-x-1/2 -translate-y-full rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
        >
            {noting ? (
                <form
                    className="flex items-center gap-1"
                    onSubmit={(e) => {
                        e.preventDefault();
                        onQuote(menu.text, note);
                        close();
                    }}
                >
                    <input
                        autoFocus
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Add a note…"
                        className="h-7 w-56 rounded border border-gray-200 px-2 text-xs outline-none focus:border-gray-400"
                    />
                    <button type="submit" className={btn}>Add</button>
                </form>
            ) : (
                <div className="flex items-center gap-0.5">
                    <button
                        type="button"
                        className={btn}
                        onClick={() => {
                            void navigator.clipboard?.writeText(menu.text);
                            close();
                        }}
                    >
                        <Copy className="h-3.5 w-3.5" /> Copy
                    </button>
                    <button
                        type="button"
                        className={btn}
                        onClick={() => {
                            onQuote(menu.text);
                            close();
                        }}
                    >
                        <MessageSquareQuote className="h-3.5 w-3.5" /> {askLabel}
                    </button>
                    <button type="button" className={btn} onClick={() => setNoting(true)}>
                        <StickyNote className="h-3.5 w-3.5" /> Annotate and ask
                    </button>
                </div>
            )}
        </div>
    );
}

/** A quoted excerpt shown as a compact pill (composer and sent messages). */
export function QuotePill({ text, note, onRemove }: { text: string; note?: string; onRemove?: () => void }) {
    return (
        <div className="flex max-w-full items-start gap-2 rounded-lg border border-gray-200 bg-white/80 px-2.5 py-1.5 text-xs text-gray-700">
            <MessageSquareQuote className="mt-0.5 h-3 w-3 shrink-0 text-gray-400" />
            <div className="min-w-0">
                <p className="line-clamp-3 italic">&ldquo;{text}&rdquo;</p>
                {note && <p className="mt-0.5 text-gray-900">{note}</p>}
            </div>
            {onRemove && (
                <button type="button" onClick={onRemove} className="ml-1 text-gray-400 hover:text-gray-700" aria-label="Remove quote">
                    ×
                </button>
            )}
        </div>
    );
}
