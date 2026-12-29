import { isFramed } from "@/lib/isFramed";

/**
 * Ask the Rose shell to open something for a K&S matter (29 Dec 2026).
 *
 * K&S runs inside Rose's /workspace frame, whose sandbox withholds
 * allow-top-navigation — so K&S cannot navigate Rose itself. It posts a
 * `ks:open` message instead; the Rose host resolves the caller's own Rose
 * project for the matter (their group's, for the shared NexaCare matter) and
 * navigates. See frontend/src/app/(pages)/workspace/[[...slug]]/page.tsx.
 *
 *   project → the matter's Rose project
 *   ask     → a new chat in that project, with an unsent message naming the
 *             task so "this task" is unambiguous to the assistant
 *   mail    → the group's mailbox for the matter
 *
 * Unframed (a direct /firm visit, which RouteBridge bounces anyway) falls back
 * to a plain navigation where one exists.
 */
export type RoseTarget = "project" | "ask" | "mail";

export function openInRose(
  target: RoseTarget,
  matterId: string,
  task?: { id: string; title: string },
): void {
  if (isFramed()) {
    window.parent.postMessage(
      { type: "ks:open", target, matterId, taskId: task?.id, taskTitle: task?.title },
      window.location.origin,
    );
    return;
  }
  if (target === "mail") window.location.assign(`/mail?matter=${matterId}`);
  else window.location.assign(`/workspace/dashboard/matter/${matterId}`);
}
