/**
 * F5 stage 2 — replays of assistant edits, keyed by the version they produce.
 * The chat stream records one when an edit arrives; a Word viewer showing the
 * edit's base bytes applies it in place instead of reloading. In memory only:
 * a replay is useful only to a viewer that is open now.
 */

export type DocEditReplay = {
    author: string;
    steps: unknown[];
    text_digest: string;
    /** SHA-256 of the bytes the edit was made against. */
    base_sha256: string;
    /** SHA-256 of the bytes it produced (the new version's file). */
    result_sha256: string;
    /** Revision ids the chat's cards name; all must exist after replay. */
    revision_ids?: string[];
};

const byVersion = new Map<string, DocEditReplay>();
const listeners = new Set<() => void>();

export function registerDocReplay(versionId: string, replay: DocEditReplay) {
    byVersion.set(versionId, replay);
    if (byVersion.size > 50) byVersion.delete(byVersion.keys().next().value as string);
    listeners.forEach((fn) => fn());
}

export function takeDocReplay(versionId: string): DocEditReplay | null {
    return byVersion.get(versionId) ?? null;
}

export async function sha256Hex(bytes: ArrayBuffer | Uint8Array): Promise<string> {
    const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const digest = await crypto.subtle.digest("SHA-256", view as BufferSource);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
