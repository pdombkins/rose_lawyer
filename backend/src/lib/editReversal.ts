/**
 * Reject = tracked reversal (Peter, 21 Dec 2026).
 *
 * Rejecting an assistant change no longer silently removes it. The change is
 * accepted into the text, then the reviewer's own tracked change reverses it:
 * the assistant's wording struck through, the original wording re-inserted,
 * both attributed to the reviewer. The reversal is recorded as its own
 * document_edits row (op "reversal", reverses_edit_id → the assistant's
 * change) with its own Accept / Reject.
 *
 * Supported for engine changes that replace words or insert a paragraph.
 * Anything else (paragraph deletions, font changes, pre-engine changes)
 * falls back to a plain reject — the caller handles that when this returns
 * null.
 */

import { applyDocxEdits, resolveDocxRevisions, type DocxAppliedChange, type DocxEdit } from "./docxEditEngine";
import { readDocxParagraphTexts } from "./docxTrackedChanges";

export type ReversibleEdit = {
    op: string | null;
    deleted_text: string | null;
    inserted_text: string | null;
    context_before: string | null;
    context_after: string | null;
};

/**
 * The words to reverse, worked out from the document itself: compare the
 * text with the change accepted against the text with it rejected. The
 * engine records only the minimal difference ("3" → "4"), which on its own
 * is too short to find again; the paragraph pair gives exact context.
 */
async function replaceCounter(acceptedBytes: Buffer, rejectedBytes: Buffer): Promise<DocxEdit | null> {
    const [now, was] = await Promise.all([readDocxParagraphTexts(acceptedBytes), readDocxParagraphTexts(rejectedBytes)]);
    if (now.length !== was.length) return null;
    const changed = now.map((t, i) => (t !== was[i] ? i : -1)).filter((i) => i >= 0);
    if (changed.length !== 1) return null;
    const a = now[changed[0]];
    const b = was[changed[0]];
    let p = 0;
    while (p < a.length && p < b.length && a[p] === b[p]) p++;
    let q = 0;
    while (q < a.length - p && q < b.length - p && a[a.length - 1 - q] === b[b.length - 1 - q]) q++;
    // Widen to whole words so the found text is never a bare character.
    while (p > 0 && /\S/.test(a[p - 1])) p--;
    while (q > 0 && /\S/.test(a[a.length - q])) q--;
    const find = a.slice(p, a.length - q);
    const replace = b.slice(p, b.length - q);
    if (!find.trim()) return null;
    return {
        find,
        replace,
        context_before: a.slice(Math.max(0, p - 40), p),
        context_after: a.slice(a.length - q, a.length - q + 40),
        reason: "Reviewer restored the original wording",
    };
}

export async function reverseEdit(
    bytes: Buffer,
    wIds: string[],
    edit: ReversibleEdit,
    author: string,
): Promise<{ bytes: Buffer; changes: DocxAppliedChange[] } | null> {
    if (!wIds.length) return null;
    const isReplace = !edit.op || edit.op === "replace";
    // Both views of the document come from the same bytes, so they are
    // worked out together.
    const [accepted, rejected] = await Promise.all([
        resolveDocxRevisions(bytes, wIds, "accept"),
        isReplace ? resolveDocxRevisions(bytes, wIds, "reject") : Promise.resolve(null),
    ]);
    if (!accepted.found) return null;
    let counter: DocxEdit | null = null;
    if (edit.op === "insert_paragraph") {
        const anchor = (edit.inserted_text ?? "").split("\n")[0].trim().slice(0, 120);
        counter = anchor ? { type: "delete_paragraph", anchor, reason: "Reviewer rejected this paragraph" } : null;
    } else if (isReplace) {
        counter = rejected?.found ? await replaceCounter(accepted.bytes, rejected.bytes) : null;
    }
    if (!counter) return null;
    const result = await applyDocxEdits(accepted.bytes, [counter], { author });
    // Only a reversal the engine itself authored can be resolved as one unit.
    if (!result.replay || result.changes.length === 0) return null;
    return { bytes: result.bytes, changes: result.changes };
}
