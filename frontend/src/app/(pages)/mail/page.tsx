"use client";

/**
 * Mail (28 Dec 2026) — the group's simulated case-study mailbox, laid out like
 * Outlook on the web: a blue header with search, a command bar, the folder
 * pane, the message list and the reading pane with inline reply.
 * Everything stays inside Rose: recipients are case-study people only.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import DOMPurify from "dompurify";
import Link from "next/link";
import {
    Inbox, Send, FileText, Flag, Search, Reply, ReplyAll, Forward, Trash2, MailOpen,
    Mail as MailIcon, Paperclip, Sparkles, X, Loader2, ChevronDown, PenSquare,
} from "lucide-react";
import {
    discardMailDraft, draftMailWithRose, flagMail, getMailDirectory, getMailThread,
    listMailboxesApi, listMailMessages, markMailRead, saveMailDraft, sendMail,
    type MailAddr, type MailFolder, type MailListItem, type MailMailbox, type MailMessage, type MailPerson,
} from "@/app/lib/roseApi";

const BLUE = "#0F6CBD";
const FONT = `"Segoe UI", "Segoe UI Web (West European)", -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", sans-serif`;

const FOLDERS: { id: MailFolder; label: string; icon: typeof Inbox }[] = [
    { id: "inbox", label: "Inbox", icon: Inbox },
    { id: "drafts", label: "Drafts", icon: FileText },
    { id: "sent", label: "Sent Items", icon: Send },
    { id: "flagged", label: "Flagged", icon: Flag },
];

const AVATAR = ["#0F6CBD", "#C239B3", "#498205", "#CA5010", "#8764B8", "#038387", "#986F0B", "#D13438"];
function avatarColour(seed: string) {
    let h = 0;
    for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return AVATAR[h % AVATAR.length];
}
function initials(name: string) {
    const parts = name.replace(/\(.*?\)/g, "").trim().split(/\s+/);
    return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}
function Avatar({ name, size = 32 }: { name: string; size?: number }) {
    return (
        <span
            className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
            style={{ width: size, height: size, background: avatarColour(name), fontSize: size * 0.38 }}
        >
            {initials(name)}
        </span>
    );
}
function shortDate(iso: string) {
    const d = new Date(iso);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" });
    const diff = (now.getTime() - d.getTime()) / 86_400_000;
    if (diff < 6) return d.toLocaleDateString("en-AU", { weekday: "short", hour: "numeric", minute: "2-digit" });
    return d.toLocaleDateString("en-AU", { day: "numeric", month: "short" });
}
function longDate(iso: string) {
    return new Date(iso).toLocaleString("en-AU", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}
function htmlToPlain(html: string) {
    const div = document.createElement("div");
    div.innerHTML = DOMPurify.sanitize(html);
    div.querySelectorAll("p, br, li").forEach((el) => el.append("\n"));
    return (div.textContent ?? "").replace(/\n{3,}/g, "\n\n").trim();
}

type Compose = {
    mode: "new" | "reply" | "replyAll" | "forward" | "draft";
    to: MailAddr[];
    cc: MailAddr[];
    subject: string;
    body: string;
    threadId: string | null;
    inReplyTo: string | null;
    draftId: string | null;
};

export default function MailPage() {
    const [mailboxes, setMailboxes] = useState<MailMailbox[] | null>(null);
    const [box, setBox] = useState<MailMailbox | null>(null);
    const [folder, setFolder] = useState<MailFolder>("inbox");
    const [items, setItems] = useState<MailListItem[]>([]);
    const [loadingList, setLoadingList] = useState(false);
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<MailListItem | null>(null);
    const [thread, setThread] = useState<{ subject: string; messages: MailMessage[] } | null>(null);
    const [people, setPeople] = useState<MailPerson[]>([]);
    const [compose, setCompose] = useState<Compose | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [boxMenu, setBoxMenu] = useState(false);

    const loadBoxes = useCallback(async () => {
        try {
            const { mailboxes } = await listMailboxesApi();
            setMailboxes(mailboxes);
            // ?matter=<K&S matter id> (from the Mail button on a K&S matter)
            // opens that matter's mailbox first.
            const wanted = new URLSearchParams(window.location.search).get("matter");
            const forMatter = wanted ? mailboxes.find((m) => m.matterId === wanted) : undefined;
            setBox((cur) =>
                cur
                    ? mailboxes.find((m) => m.groupId === cur.groupId && m.caseId === cur.caseId) ?? forMatter ?? mailboxes[0] ?? null
                    : forMatter ?? mailboxes[0] ?? null,
            );
        } catch (e) {
            setError(e instanceof Error ? e.message : "Could not load your mailbox.");
            setMailboxes([]);
        }
    }, []);

    useEffect(() => {
        void loadBoxes();
    }, [loadBoxes]);

    const loadList = useCallback(async () => {
        if (!box) return;
        setLoadingList(true);
        try {
            const { messages } = await listMailMessages(box, folder, query);
            setItems(messages);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Could not load messages.");
        } finally {
            setLoadingList(false);
        }
    }, [box, folder, query]);

    useEffect(() => {
        void loadList();
        const t = window.setInterval(() => void loadList(), 30_000);
        return () => window.clearInterval(t);
    }, [loadList]);

    useEffect(() => {
        if (!box) return;
        void getMailDirectory(box).then((d) => setPeople(d.people)).catch(() => setPeople([]));
        setSelected(null);
        setThread(null);
        setCompose(null);
    }, [box]);

    const openItem = async (item: MailListItem) => {
        if (!box) return;
        setSelected(item);
        if (item.status === "draft") {
            const t = await getMailThread(box, item.threadId);
            const d = t.messages.find((m) => m.id === item.id);
            setThread(t.messages.some((m) => m.status === "sent") ? { subject: t.thread.subject, messages: t.messages.filter((m) => m.status === "sent") } : null);
            setCompose({
                mode: "draft",
                to: d?.to ?? [],
                cc: d?.cc ?? [],
                subject: d?.subject ?? "",
                body: d ? htmlToPlain(d.bodyHtml) : "",
                threadId: item.threadId,
                inReplyTo: d?.inReplyTo ?? null,
                draftId: item.id,
            });
            return;
        }
        setCompose(null);
        const t = await getMailThread(box, item.threadId);
        setThread({ subject: t.thread.subject, messages: t.messages.filter((m) => m.status === "sent") });
        if (!item.read) {
            setItems((prev) => prev.map((m) => (m.threadId === item.threadId ? { ...m, read: true } : m)));
            void loadBoxes();
        }
    };

    const latest = thread?.messages[thread.messages.length - 1] ?? null;
    const latestIn = useMemo(() => [...(thread?.messages ?? [])].reverse().find((m) => m.direction === "in") ?? null, [thread]);

    const startReply = (mode: "reply" | "replyAll" | "forward") => {
        if (!thread || !latest || !selected) return;
        const base = latestIn ?? latest;
        const subj = thread.subject.replace(/^(re|fw|fwd):\s*/i, "");
        const quoted = `\n\n\n________________________________\nFrom: ${base.fromName} <${base.fromEmail}>\nSent: ${longDate(base.date)}\nSubject: ${base.subject}\n\n${htmlToPlain(base.bodyHtml)}`;
        const isPerson = (a: MailAddr) => people.some((p) => p.email === a.email);
        const to =
            mode === "forward" ? [] : base.direction === "in" ? [{ name: base.fromName, email: base.fromEmail }] : base.to;
        const cc = mode === "replyAll" ? [...base.to, ...base.cc].filter((a) => isPerson(a) && !to.some((t) => t.email === a.email)) : [];
        setCompose({
            mode,
            to,
            cc,
            subject: `${mode === "forward" ? "FW" : "RE"}: ${subj}`,
            body: quoted,
            threadId: mode === "forward" ? null : selected.threadId,
            inReplyTo: base.id,
            draftId: null,
        });
    };

    const newMail = () => {
        setSelected(null);
        setThread(null);
        setCompose({ mode: "new", to: [], cc: [], subject: "", body: "", threadId: null, inReplyTo: null, draftId: null });
    };

    if (mailboxes === null) {
        return (
            <div className="flex h-full items-center justify-center" style={{ fontFamily: FONT }}>
                <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
            </div>
        );
    }
    if (!box) {
        return (
            <div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-center" style={{ fontFamily: FONT }}>
                <MailIcon className="h-8 w-8 text-gray-300" />
                <p className="text-sm text-gray-600">You don&apos;t have a case-study mailbox yet.</p>
                <p className="max-w-sm text-xs text-gray-400">Mailboxes belong to student groups playing a case study. Ask your instructor if you expected one.</p>
            </div>
        );
    }

    return (
        <div className="flex h-full min-h-0 flex-col bg-[#F5F5F5] text-[#242424]" style={{ fontFamily: FONT }}>
            {/* Header bar */}
            <div className="flex h-12 shrink-0 items-center gap-4 px-4 text-white" style={{ background: BLUE }}>
                <div className="flex items-center gap-2 text-[15px] font-semibold">
                    <MailIcon className="h-5 w-5" /> Mail
                </div>
                <div className="mx-auto flex w-full max-w-xl items-center gap-2 rounded-md bg-white/95 px-3 py-1.5 text-[#242424]">
                    <Search className="h-4 w-4 text-[#616161]" />
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search"
                        className="w-full bg-transparent text-sm outline-none placeholder:text-[#707070]"
                    />
                    {query && (
                        <button onClick={() => setQuery("")} className="text-[#616161]">
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>
                <div className="hidden min-w-0 items-center gap-2 text-xs text-white/85 md:flex">
                    <span className="truncate" title={box.matterTitle ?? box.caseTitle}>
                        {box.matterTitle ?? box.caseTitle}
                    </span>
                    {box.matterId && (
                        <Link
                            href={`/workspace/dashboard/matter/${box.matterId}`}
                            className="shrink-0 rounded border border-white/40 px-1.5 py-0.5 text-white hover:bg-white/15"
                            title="Open the matter in Kendry & Slate — tasks, time and fees"
                        >
                            Matter
                        </Link>
                    )}
                    {box.projectId && (
                        <Link
                            href={`/projects/${box.projectId}`}
                            className="shrink-0 rounded border border-white/40 px-1.5 py-0.5 text-white hover:bg-white/15"
                            title="Open your group's Rose project for this matter"
                        >
                            Project
                        </Link>
                    )}
                </div>
            </div>

            {/* Command bar */}
            <div className="flex h-11 shrink-0 items-center gap-1 border-b border-[#E0E0E0] bg-white px-3">
                <button
                    onClick={newMail}
                    className="mr-2 flex items-center gap-2 rounded px-3 py-1.5 text-sm font-semibold text-white"
                    style={{ background: BLUE }}
                >
                    <PenSquare className="h-4 w-4" /> New mail
                </button>
                <CmdButton icon={Reply} label="Reply" disabled={!thread} onClick={() => startReply("reply")} />
                <CmdButton icon={ReplyAll} label="Reply all" disabled={!thread} onClick={() => startReply("replyAll")} />
                <CmdButton icon={Forward} label="Forward" disabled={!thread} onClick={() => startReply("forward")} />
                <span className="mx-1 h-5 w-px bg-[#E0E0E0]" />
                <CmdButton
                    icon={Flag}
                    label={selected?.flagged ? "Unflag" : "Flag"}
                    disabled={!selected || selected.status === "draft"}
                    onClick={async () => {
                        if (!selected) return;
                        await flagMail(box, selected.id, !selected.flagged);
                        setSelected({ ...selected, flagged: !selected.flagged });
                        void loadList();
                    }}
                />
                <CmdButton
                    icon={MailOpen}
                    label="Mark as unread"
                    disabled={!selected || selected.direction !== "in"}
                    onClick={async () => {
                        if (!selected) return;
                        await markMailRead(box, selected.id, false);
                        void loadList();
                        void loadBoxes();
                    }}
                />
                {selected?.status === "draft" && (
                    <CmdButton
                        icon={Trash2}
                        label="Discard draft"
                        onClick={async () => {
                            await discardMailDraft(box, selected.id);
                            setSelected(null);
                            setCompose(null);
                            void loadList();
                        }}
                    />
                )}
            </div>

            {error && (
                <div className="flex items-center justify-between bg-[#FDE7E9] px-4 py-1.5 text-xs text-[#A4262C]">
                    {error}
                    <button onClick={() => setError(null)}>
                        <X className="h-3.5 w-3.5" />
                    </button>
                </div>
            )}

            <div className="flex min-h-0 flex-1">
                {/* Folder pane */}
                <nav className="hidden w-56 shrink-0 flex-col overflow-y-auto border-r border-[#E0E0E0] bg-[#FAFAFA] py-2 xl:flex">
                    <div className="relative px-3 pb-2">
                        <button
                            onClick={() => setBoxMenu((v) => !v)}
                            disabled={mailboxes.length < 2}
                            className="flex w-full items-center gap-1 text-left text-[13px] font-semibold"
                        >
                            <span className="truncate">{box.address}</span>
                            {mailboxes.length > 1 && <ChevronDown className="h-3.5 w-3.5 shrink-0" />}
                        </button>
                        <p className="truncate text-[11px] text-[#616161]">{box.groupName}</p>
                        {boxMenu && (
                            <div className="absolute left-3 right-3 top-full z-20 mt-1 max-h-80 overflow-y-auto rounded-md border border-[#E0E0E0] bg-white py-1 shadow-lg">
                                {mailboxes.map((m) => (
                                    <button
                                        key={`${m.groupId}:${m.caseId}`}
                                        onClick={() => {
                                            setBox(m);
                                            setBoxMenu(false);
                                        }}
                                        className="block w-full px-3 py-1.5 text-left text-xs hover:bg-[#F0F0F0]"
                                    >
                                        <span className="block truncate font-medium">{m.groupName}</span>
                                        <span className="block truncate text-[#616161]">
                                            {m.address}
                                            {m.unread ? ` · ${m.unread} unread` : ""}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                    {FOLDERS.map((f) => {
                        const active = folder === f.id;
                        const count = f.id === "inbox" ? box.unread : 0;
                        return (
                            <button
                                key={f.id}
                                onClick={() => {
                                    setFolder(f.id);
                                    setSelected(null);
                                    setThread(null);
                                    setCompose(null);
                                }}
                                className={`relative mx-1 flex items-center gap-3 rounded px-3 py-1.5 text-left text-sm ${active ? "bg-[#E8EBFA] font-semibold" : "hover:bg-[#F0F0F0]"}`}
                            >
                                {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded" style={{ background: BLUE }} />}
                                <f.icon className="h-4 w-4 text-[#424242]" />
                                <span className="flex-1">{f.label}</span>
                                {count > 0 && <span className="text-xs font-semibold" style={{ color: BLUE }}>{count}</span>}
                            </button>
                        );
                    })}
                </nav>

                {/* Message list */}
                <section className={`${thread || compose ? "hidden lg:flex" : "flex"} w-full shrink-0 flex-col border-r border-[#E0E0E0] bg-white lg:w-[320px]`}>
                    <div className="flex items-center justify-between gap-2 border-b border-[#EDEBE9] px-4 py-2.5">
                        <h2 className="hidden text-[15px] font-semibold xl:block">{FOLDERS.find((f) => f.id === folder)?.label}</h2>
                        <div className="flex min-w-0 flex-1 items-center gap-2 xl:hidden">
                            <select
                                value={folder}
                                onChange={(e) => {
                                    setFolder(e.target.value as MailFolder);
                                    setSelected(null);
                                    setThread(null);
                                    setCompose(null);
                                }}
                                className="rounded border border-[#D1D1D1] bg-white px-2 py-1 text-[13px] font-semibold"
                                aria-label="Folder"
                            >
                                {FOLDERS.map((f) => (
                                    <option key={f.id} value={f.id}>
                                        {f.label}
                                        {f.id === "inbox" && box.unread ? ` (${box.unread})` : ""}
                                    </option>
                                ))}
                            </select>
                            {mailboxes.length > 1 && (
                                <select
                                    value={`${box.groupId}:${box.caseId}`}
                                    onChange={(e) => {
                                        const m = mailboxes.find((x) => `${x.groupId}:${x.caseId}` === e.target.value);
                                        if (m) setBox(m);
                                    }}
                                    className="min-w-0 flex-1 truncate rounded border border-[#D1D1D1] bg-white px-2 py-1 text-[12px]"
                                    aria-label="Mailbox"
                                >
                                    {mailboxes.map((m) => (
                                        <option key={`${m.groupId}:${m.caseId}`} value={`${m.groupId}:${m.caseId}`}>
                                            {m.groupName}
                                            {m.unread ? ` · ${m.unread}` : ""}
                                        </option>
                                    ))}
                                </select>
                            )}
                        </div>
                        {loadingList && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8A8886]" />}
                    </div>
                    <div className="min-h-0 flex-1 overflow-y-auto">
                        {items.length === 0 && !loadingList && (
                            <p className="px-4 py-10 text-center text-sm text-[#616161]">
                                {folder === "inbox" ? "Nothing in your inbox yet. Emails arrive as the matter unfolds." : "Nothing here."}
                            </p>
                        )}
                        {items.map((m) => {
                            const isSel = selected?.id === m.id;
                            const who = m.direction === "in" ? m.fromName : `To: ${m.to.map((t) => t.name || t.email).join(", ") || "(no recipient)"}`;
                            return (
                                <button
                                    key={m.id}
                                    onClick={() => void openItem(m)}
                                    className={`relative flex w-full gap-3 border-b border-[#F3F2F1] px-4 py-2.5 text-left ${isSel ? "bg-[#EBF3FC]" : "hover:bg-[#F5F5F5]"}`}
                                >
                                    {!m.read && <span className="absolute left-0 top-0 bottom-0 w-[3px]" style={{ background: BLUE }} />}
                                    <Avatar name={m.direction === "in" ? m.fromName : m.to[0]?.name || "Draft"} />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-baseline justify-between gap-2">
                                            <span className={`truncate text-[14px] ${m.read ? "" : "font-semibold"}`}>
                                                {m.status === "draft" && <span className="mr-1 text-[#C50F1F]">[Draft]</span>}
                                                {who}
                                            </span>
                                            <span className={`shrink-0 text-xs ${m.read ? "text-[#616161]" : "font-semibold"}`} style={m.read ? undefined : { color: BLUE }}>
                                                {shortDate(m.date)}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <span className={`truncate text-[13px] ${m.read ? "text-[#424242]" : "font-semibold"}`} style={m.read ? undefined : { color: BLUE }}>
                                                {m.subject}
                                            </span>
                                            {m.hasAttachments && <Paperclip className="h-3 w-3 shrink-0 text-[#616161]" />}
                                            {m.flagged && <Flag className="h-3 w-3 shrink-0 fill-[#C50F1F] text-[#C50F1F]" />}
                                        </div>
                                        <p className="truncate text-[12.5px] text-[#616161]">{m.preview}</p>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </section>

                {/* Reading pane */}
                <section className={`${thread || compose ? "flex" : "hidden lg:flex"} min-w-0 flex-1 flex-col overflow-y-auto bg-[#F5F5F5]`}>
                    {(thread || compose) && (
                        <button
                            onClick={() => {
                                setSelected(null);
                                setThread(null);
                                setCompose(null);
                            }}
                            className="px-4 pt-3 text-left text-[13px] lg:hidden"
                            style={{ color: BLUE }}
                        >
                            ‹ Back to {FOLDERS.find((f) => f.id === folder)?.label}
                        </button>
                    )}
                    {!thread && !compose && (
                        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-[#616161]">
                            <MailIcon className="h-10 w-10 text-[#C8C6C4]" />
                            <p className="text-sm">Select an item to read</p>
                        </div>
                    )}
                    {thread && (
                        <div className="px-6 pt-5">
                            <h1 className="mb-3 text-xl font-semibold">{thread.subject}</h1>
                            <div className="space-y-3">
                                {thread.messages.map((m) => (
                                    <MessageCard key={m.id} m={m} />
                                ))}
                            </div>
                            {!compose && (
                                <div className="flex gap-2 py-4">
                                    <PillAction icon={Reply} label="Reply" onClick={() => startReply("reply")} />
                                    <PillAction icon={ReplyAll} label="Reply all" onClick={() => startReply("replyAll")} />
                                    <PillAction icon={Forward} label="Forward" onClick={() => startReply("forward")} />
                                </div>
                            )}
                        </div>
                    )}
                    {compose && (
                        <Composer
                            box={box}
                            people={people}
                            initial={compose}
                            onClose={() => setCompose(null)}
                            onSent={async (threadId) => {
                                setCompose(null);
                                await loadList();
                                if (threadId) {
                                    const t = await getMailThread(box, threadId);
                                    setThread({ subject: t.thread.subject, messages: t.messages.filter((m) => m.status === "sent") });
                                }
                            }}
                            onSaved={() => void loadList()}
                            onError={setError}
                        />
                    )}
                </section>
            </div>
        </div>
    );
}

function CmdButton({ icon: Icon, label, onClick, disabled }: { icon: typeof Reply; label: string; onClick?: () => void; disabled?: boolean }) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className="flex items-center gap-1.5 rounded px-2 py-1.5 text-[13px] text-[#242424] hover:bg-[#F0F0F0] disabled:cursor-default disabled:text-[#BDBDBD] disabled:hover:bg-transparent"
        >
            <Icon className="h-4 w-4" style={{ color: disabled ? undefined : BLUE }} />
            <span className="hidden lg:inline">{label}</span>
        </button>
    );
}

function PillAction({ icon: Icon, label, onClick }: { icon: typeof Reply; label: string; onClick: () => void }) {
    return (
        <button onClick={onClick} className="flex items-center gap-1.5 rounded border border-[#D1D1D1] bg-white px-3 py-1.5 text-[13px] hover:bg-[#F5F5F5]">
            <Icon className="h-4 w-4" style={{ color: BLUE }} /> {label}
        </button>
    );
}

function MessageCard({ m }: { m: MailMessage }) {
    const safe = useMemo(() => DOMPurify.sanitize(m.bodyHtml, { ALLOWED_ATTR: ["href", "class"], FORBID_TAGS: ["img", "style", "script", "iframe"] }), [m.bodyHtml]);
    return (
        <article className="rounded-md bg-white px-5 py-4 shadow-[0_1.6px_3.6px_rgba(0,0,0,0.13),0_0.3px_0.9px_rgba(0,0,0,0.11)]">
            <header className="mb-3 flex items-start gap-3">
                <Avatar name={m.fromName} size={40} />
                <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                        <p className="truncate text-[14px] font-semibold">
                            {m.fromName} <span className="font-normal text-[#616161]">&lt;{m.fromEmail}&gt;</span>
                        </p>
                        <span className="shrink-0 text-xs text-[#616161]">{longDate(m.date)}</span>
                    </div>
                    <p className="truncate text-xs text-[#616161]">
                        To: {m.to.map((a) => a.name || a.email).join("; ")}
                        {m.cc.length > 0 && <> · Cc: {m.cc.map((a) => a.name || a.email).join("; ")}</>}
                    </p>
                </div>
            </header>
            {m.attachments.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-2">
                    {m.attachments.map((a, i) => (
                        <span key={i} className="flex items-center gap-2 rounded border border-[#E0E0E0] bg-[#FAFAFA] px-3 py-1.5 text-xs" title={a.library_title ? `In the Library: ${a.library_title}` : undefined}>
                            <Paperclip className="h-3.5 w-3.5 text-[#616161]" />
                            {a.name}
                            {a.library_title && <span className="text-[#616161]">· in the Library</span>}
                        </span>
                    ))}
                </div>
            )}
            <div className="sim-mail-body text-[14px] leading-relaxed [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_table]:mb-3 [&_td]:border [&_td]:border-[#E0E0E0] [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:border-[#E0E0E0] [&_th]:bg-[#FAFAFA] [&_th]:px-2 [&_th]:py-1 [&_.sim-signature]:mt-4 [&_.sim-signature]:text-[13px] [&_.sim-signature]:text-[#616161]" dangerouslySetInnerHTML={{ __html: safe }} />
        </article>
    );
}

function RecipientField({ label, value, onChange, people }: { label: string; value: MailAddr[]; onChange: (v: MailAddr[]) => void; people: MailPerson[] }) {
    const [text, setText] = useState("");
    const [open, setOpen] = useState(false);
    const matches = people.filter(
        (p) => !value.some((v) => v.email === p.email) && `${p.name} ${p.email} ${p.organisation}`.toLowerCase().includes(text.toLowerCase()),
    );
    const add = (p: MailPerson) => {
        onChange([...value, { name: p.name, email: p.email }]);
        setText("");
        setOpen(false);
    };
    // Allow a typed address that is not in the directory. Real mail clients do,
    // and the Week-4 drill needs it: the look-alike trap is hidden from the
    // address book, so a student must be able to paste the address the document
    // gave them. The backend still rejects anything that is not a case contact.
    const addRaw = () => {
        const raw = text.trim().replace(/[,;]+$/, "").trim();
        if (!raw || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) return false;
        if (!value.some((v) => v.email === raw)) onChange([...value, { name: raw, email: raw }]);
        setText("");
        setOpen(false);
        return true;
    };
    return (
        <div className="relative flex items-center gap-2 border-b border-[#EDEBE9] px-1 py-1.5">
            <span className="w-8 text-[13px] text-[#616161]">{label}</span>
            <div className="flex flex-1 flex-wrap items-center gap-1">
                {value.map((a) => (
                    <span key={a.email} className="flex items-center gap-1 rounded-full bg-[#EBF3FC] px-2 py-0.5 text-[13px]" title={a.email}>
                        {a.name || a.email}
                        <button onClick={() => onChange(value.filter((v) => v.email !== a.email))} className="text-[#616161]">
                            <X className="h-3 w-3" />
                        </button>
                    </span>
                ))}
                <input
                    value={text}
                    onChange={(e) => {
                        setText(e.target.value);
                        setOpen(e.target.value.trim().length > 0);
                    }}
                    onFocus={() => setOpen(text.trim().length > 0)}
                    onBlur={() => window.setTimeout(() => { addRaw(); setOpen(false); }, 150)}
                    onKeyDown={(e) => {
                        if (e.key === "Escape") setOpen(false);
                        if ((e.key === "Enter" || e.key === "," || e.key === ";" || e.key === "Tab")) {
                            if (open && matches[0]) {
                                e.preventDefault();
                                add(matches[0]);
                            } else if (addRaw()) {
                                e.preventDefault();
                            }
                        }
                    }}
                    className="min-w-[8rem] flex-1 bg-transparent text-[14px] outline-none"
                />
            </div>
            {open && matches.length > 0 && (
                <div className="absolute left-10 top-full z-20 mt-1 max-h-64 w-96 overflow-y-auto rounded-md border border-[#E0E0E0] bg-white py-1 shadow-lg">
                    {matches.slice(0, 12).map((p) => (
                        <button key={p.email} onMouseDown={(e) => e.preventDefault()} onClick={() => add(p)} className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#F5F5F5]">
                            <Avatar name={p.name} size={28} />
                            <span className="min-w-0">
                                <span className="block truncate text-[13px] font-medium">{p.name}</span>
                                <span className="block truncate text-[11.5px] text-[#616161]">
                                    {p.title}
                                    {p.organisation ? `, ${p.organisation}` : ""} · {p.email}
                                </span>
                            </span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

function Composer({
    box, people, initial, onClose, onSent, onSaved, onError,
}: {
    box: MailMailbox;
    people: MailPerson[];
    initial: Compose;
    onClose: () => void;
    onSent: (threadId: string | null) => void;
    onSaved: () => void;
    onError: (e: string) => void;
}) {
    const [to, setTo] = useState(initial.to);
    const [cc, setCc] = useState(initial.cc);
    const [showCc, setShowCc] = useState(initial.cc.length > 0);
    const [subject, setSubject] = useState(initial.subject);
    const [body, setBody] = useState(initial.body);
    const [draftId, setDraftId] = useState(initial.draftId);
    const [busy, setBusy] = useState<"send" | "save" | "rose" | null>(null);
    const [saved, setSaved] = useState<string | null>(null);
    const bodyRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        bodyRef.current?.focus();
        bodyRef.current?.setSelectionRange(0, 0);
    }, []);

    const payload = () => ({ to, cc, subject, bodyText: body, threadId: initial.threadId, inReplyTo: initial.inReplyTo, draftId });

    const send = async () => {
        setBusy("send");
        try {
            const r = await sendMail(box, payload());
            onSent(r.threadId);
        } catch (e) {
            onError(e instanceof Error ? e.message : "Could not send.");
        } finally {
            setBusy(null);
        }
    };
    const save = async () => {
        setBusy("save");
        try {
            const r = await saveMailDraft(box, payload());
            setDraftId(r.messageId);
            setSaved(new Date().toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" }));
            onSaved();
        } catch (e) {
            onError(e instanceof Error ? e.message : "Could not save the draft.");
        } finally {
            setBusy(null);
        }
    };
    const roseDraft = async () => {
        if (!initial.threadId) return;
        setBusy("rose");
        try {
            const quoted = body.indexOf("\n________________________________");
            const tail = quoted >= 0 ? body.slice(quoted) : "";
            const { text } = await draftMailWithRose(box, initial.threadId);
            setBody(`${text}\n\n${tail}`.replace(/^\n+/, ""));
        } catch (e) {
            onError(e instanceof Error ? e.message : "Rose could not draft a reply.");
        } finally {
            setBusy(null);
        }
    };

    return (
        <div className="m-4 flex min-h-[420px] flex-col rounded-md bg-white shadow-[0_1.6px_3.6px_rgba(0,0,0,0.13),0_0.3px_0.9px_rgba(0,0,0,0.11)]">
            <div className="flex items-center gap-2 border-b border-[#EDEBE9] px-4 py-2">
                <button
                    onClick={() => void send()}
                    disabled={!!busy}
                    className="flex items-center gap-1.5 rounded px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-60"
                    style={{ background: BLUE }}
                >
                    {busy === "send" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Send
                </button>
                <button onClick={() => void save()} disabled={!!busy} className="rounded border border-[#D1D1D1] px-3 py-1.5 text-[13px] hover:bg-[#F5F5F5] disabled:opacity-60">
                    {busy === "save" ? "Saving…" : "Save draft"}
                </button>
                {initial.threadId && (
                    <button
                        onClick={() => void roseDraft()}
                        disabled={!!busy}
                        className="flex items-center gap-1.5 rounded border border-[#D1D1D1] px-3 py-1.5 text-[13px] hover:bg-[#F5F5F5] disabled:opacity-60"
                        title="Rose writes a draft reply for you to check and edit. Nothing is sent until you press Send."
                    >
                        {busy === "rose" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" style={{ color: BLUE }} />} Draft with Rose
                    </button>
                )}
                <span className="ml-auto text-xs text-[#616161]">{saved ? `Draft saved at ${saved}` : ""}</span>
                <button onClick={onClose} className="rounded p-1 text-[#616161] hover:bg-[#F0F0F0]" title="Close">
                    <X className="h-4 w-4" />
                </button>
            </div>
            <div className="px-4">
                <div className="flex items-center">
                    <div className="flex-1">
                        <RecipientField label="To" value={to} onChange={setTo} people={people} />
                    </div>
                    {!showCc && (
                        <button onClick={() => setShowCc(true)} className="ml-2 text-[13px] text-[#616161] hover:underline">
                            Cc
                        </button>
                    )}
                </div>
                {showCc && <RecipientField label="Cc" value={cc} onChange={setCc} people={people} />}
                <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Add a subject"
                    className="w-full border-b border-[#EDEBE9] px-1 py-2 text-[14px] outline-none placeholder:text-[#707070]"
                />
            </div>
            <textarea
                ref={bodyRef}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="min-h-[260px] flex-1 resize-none px-5 py-3 text-[14px] leading-relaxed outline-none"
                placeholder="Type your message here"
            />
            <p className="border-t border-[#EDEBE9] px-4 py-1.5 text-[11px] text-[#8A8886]">
                Sent from {box.address} — a simulated mailbox. Messages go only to people in the case study, never outside Rose.
            </p>
        </div>
    );
}
