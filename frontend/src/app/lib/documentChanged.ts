/**
 * A document's stored file changed in place (accept, reject, reversal): open
 * Word viewers for it fetch the file again. The old docx-preview viewer
 * patched its DOM optimistically instead; the engine viewer re-reads.
 */

const listeners = new Set<(documentId: string) => void>();

export function notifyDocumentChanged(documentId: string) {
    listeners.forEach((fn) => fn(documentId));
}

export function onDocumentChanged(fn: (documentId: string) => void): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
}
