/**
 * Simulated email tools for the assistant (28 Dec 2026). The assistant can
 * read the group's case-study mailbox and SAVE DRAFTS — never send. A student
 * reviews the draft in Mail and presses Send (Peter's decision, 28 Dec).
 */

export const MAIL_TOOLS = [
    {
        type: "function",
        function: {
            name: "mail_list",
            description:
                "List the user's group mailbox(es) for the case-study email simulation (the Mail page) and the most recent emails in a folder. Use when the user asks about emails from the client, the other side or colleagues in the simulation, or before drafting a reply.",
            parameters: {
                type: "object",
                properties: {
                    folder: { type: "string", description: "inbox (default) | sent | drafts" },
                    mailbox: { type: "string", description: "Optional mailbox address, if the user has more than one." },
                },
            },
        },
    },
    {
        type: "function",
        function: {
            name: "mail_read_thread",
            description: "Read a whole email conversation from the group's simulated mailbox, oldest first.",
            parameters: {
                type: "object",
                properties: { thread_id: { type: "string", description: "Conversation id from mail_list." } },
                required: ["thread_id"],
            },
        },
    },
    {
        type: "function",
        function: {
            name: "mail_save_draft",
            description:
                "Save an email as a DRAFT in the group's simulated mailbox (Drafts folder). It is not sent: tell the user to review it in Mail and send it themselves. Recipients must be people in the case study (see mail_list for addresses). To reply, pass the thread_id.",
            parameters: {
                type: "object",
                properties: {
                    thread_id: { type: "string", description: "Conversation to reply in; omit for a new email." },
                    to: { type: "array", items: { type: "string" }, description: "Recipient email addresses." },
                    cc: { type: "array", items: { type: "string" } },
                    subject: { type: "string" },
                    body: { type: "string", description: "Plain-text email body." },
                    mailbox: { type: "string", description: "Optional mailbox address, if the user has more than one." },
                },
                required: ["to", "subject", "body"],
            },
        },
    },
];

export const MAIL_TOOL_NAMES = new Set(["mail_list", "mail_read_thread", "mail_save_draft"]);
