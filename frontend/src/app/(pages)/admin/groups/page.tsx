"use client";

/**
 * Admin → Student groups. Create a group, paste a whole class list in one go
 * (match-on-signup: unregistered emails activate when that email registers),
 * and see where each group has project access.
 */

import { GroupResponseDefaults } from "@/app/components/admin/ResponseDefaultsEditor";
import { useCallback, useEffect, useState } from "react";
import {
    ArrowLeft,
    Briefcase,
    CheckCircle2,
    Clock,
    Loader2,
    Mail,
    Plus,
    Trash2,
    Users,
} from "lucide-react";
import {
    addGroupMatter,
    addGroupMembers,
    createGroup,
    deleteGroup,
    getGroup,
    inviteGroup,
    listGroups,
    listMattersCatalog,
    removeGroupMatter,
    removeGroupMember,
    type GroupMatter,
    type KsMatterSummary,
    type UserGroup,
    type UserGroupGrant,
    type UserGroupMember,
} from "@/app/lib/roseApi";

export default function AdminGroupsPage() {
    const [groups, setGroups] = useState<UserGroup[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [newName, setNewName] = useState("");
    const [busy, setBusy] = useState(false);

    // Detail state
    const [openId, setOpenId] = useState<string | null>(null);
    const [members, setMembers] = useState<UserGroupMember[]>([]);
    const [grants, setGrants] = useState<UserGroupGrant[]>([]);
    const [detailLoading, setDetailLoading] = useState(false);
    const [emailBlob, setEmailBlob] = useState("");
    const [importResult, setImportResult] = useState<string | null>(null);
    const [inviteResult, setInviteResult] = useState<string | null>(null);

    // Kendry & Slate matter assignment
    const [matters, setMatters] = useState<GroupMatter[]>([]);
    const [mattersCatalog, setMattersCatalog] = useState<KsMatterSummary[]>([]);
    const [selectedMatterId, setSelectedMatterId] = useState("");
    const [matterBusy, setMatterBusy] = useState(false);
    const [matterResult, setMatterResult] = useState<string | null>(null);

    const refresh = useCallback(async () => {
        try {
            const data = await listGroups();
            setGroups(data.groups);
        } catch {
            setError("Could not load groups (admin access required).");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void refresh();
    }, [refresh]);

    useEffect(() => {
        listMattersCatalog()
            .then((data) => setMattersCatalog(data.matters))
            .catch(() => {
                // Non-fatal: the assign-matter picker just stays empty.
            });
    }, []);

    const openGroup = useCallback(async (id: string) => {
        setOpenId(id);
        setDetailLoading(true);
        setImportResult(null);
        setInviteResult(null);
        setMatterResult(null);
        try {
            const data = await getGroup(id);
            setMembers(data.members);
            setGrants(data.grants);
            setMatters(data.matters);
        } finally {
            setDetailLoading(false);
        }
    }, []);

    const handleCreate = async () => {
        const name = newName.trim();
        if (!name || busy) return;
        setBusy(true);
        try {
            const { group } = await createGroup(name);
            setNewName("");
            await refresh();
            await openGroup(group.id);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Could not create group");
        } finally {
            setBusy(false);
        }
    };

    const handleImport = async () => {
        if (!openId || !emailBlob.trim() || busy) return;
        setBusy(true);
        setImportResult(null);
        try {
            const res = await addGroupMembers(openId, emailBlob);
            setEmailBlob("");
            setImportResult(
                `Added ${res.added} member${res.added === 1 ? "" : "s"}` +
                    (res.invalid.length > 0
                        ? ` — skipped ${res.invalid.length} invalid: ${res.invalid.join(", ")}`
                        : ""),
            );
            await openGroup(openId);
            await refresh();
        } catch (e) {
            setImportResult(
                e instanceof Error ? e.message : "Import failed",
            );
        } finally {
            setBusy(false);
        }
    };

    const handleInvite = async (force = false) => {
        if (!openId || busy) return;
        if (
            force &&
            !window.confirm(
                `Re-send an invitation to ALL ${members.length} members of this group, including those shown as registered?\n\nUse this when invitation links were consumed before the recipients could click them.`,
            )
        )
            return;
        setBusy(true);
        setInviteResult(null);
        try {
            const res = await inviteGroup(openId, force);
            const parts = [`Sent ${res.invited} invite${res.invited === 1 ? "" : "s"}`];
            if (res.skipped_registered > 0)
                parts.push(`${res.skipped_registered} already had accounts`);
            if (res.failed.length > 0)
                parts.push(
                    `${res.failed.length} failed (${res.failed
                        .slice(0, 3)
                        .map((f) => f.email)
                        .join(", ")}${res.failed.length > 3 ? "…" : ""})`,
                );
            setInviteResult(parts.join(" · "));
            await openGroup(openId);
            await refresh();
        } catch (e) {
            setInviteResult(e instanceof Error ? e.message : "Invite failed");
        } finally {
            setBusy(false);
        }
    };

    const handleAddMatter = async () => {
        if (!openId || !selectedMatterId || matterBusy) return;
        setMatterBusy(true);
        setMatterResult(null);
        try {
            await addGroupMatter(openId, selectedMatterId);
            setSelectedMatterId("");
            await openGroup(openId);
            await refresh();
        } catch (e) {
            setMatterResult(
                e instanceof Error ? e.message : "Could not assign matter",
            );
        } finally {
            setMatterBusy(false);
        }
    };

    const handleRemoveMatter = async (matterId: string) => {
        if (!openId || matterBusy) return;
        setMatterBusy(true);
        setMatterResult(null);
        try {
            await removeGroupMatter(openId, matterId);
            await openGroup(openId);
            await refresh();
        } catch (e) {
            setMatterResult(
                e instanceof Error ? e.message : "Could not unassign matter",
            );
        } finally {
            setMatterBusy(false);
        }
    };

    const openGroupMeta = groups.find((g) => g.id === openId);
    const pendingCount = members.filter((m) => !m.registered).length;

    return (
        <div className="h-full overflow-y-auto bg-gray-50/80">
            <div className="mx-auto max-w-4xl p-6">
            <div className="mb-6 flex items-center gap-3">
                <a href="/admin" className="text-gray-400 hover:text-gray-700">
                    <ArrowLeft className="h-5 w-5" />
                </a>
                <div>
                    <h1 className="flex items-center gap-2 text-xl font-semibold text-gray-900">
                        <Users className="h-5 w-5" /> Student groups
                    </h1>
                    <p className="text-sm text-gray-500">
                        Invite a whole class in one go and manage its project
                        access as a group. Students without an account get
                        access automatically when they register with the same
                        email.
                    </p>
                </div>
            </div>

            {error && (
                <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                </p>
            )}

            {openId === null ? (
                <>
                    <GroupResponseDefaults groups={groups} onSaved={() => void refresh()} />
                    <div className="mb-4 flex items-center gap-2">
                        <input
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            onKeyDown={(e) =>
                                e.key === "Enter" && void handleCreate()
                            }
                            placeholder="New group name — e.g. LAWS3850 2026 T2"
                            className="min-w-0 flex-1 rounded-md border border-gray-200 px-3 py-2 text-sm outline-none focus:border-gray-400"
                        />
                        <button
                            onClick={() => void handleCreate()}
                            disabled={!newName.trim() || busy}
                            className="flex items-center gap-1.5 rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-40"
                        >
                            <Plus className="h-4 w-4" /> Create
                        </button>
                    </div>

                    {loading ? (
                        <div className="flex justify-center p-10">
                            <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
                        </div>
                    ) : groups.length === 0 ? (
                        <p className="rounded-2xl bg-white p-8 text-center text-sm text-gray-500 shadow-sm ring-1 ring-gray-200">
                            No groups yet — create one above, then paste the
                            class email list.
                        </p>
                    ) : (
                        <ul className="space-y-2">
                            {groups.map((g) => (
                                <li key={g.id}>
                                    <button
                                        onClick={() => void openGroup(g.id)}
                                        className="flex w-full items-center gap-3 rounded-2xl bg-white p-4 text-left shadow-sm ring-1 ring-gray-200 transition-colors hover:bg-gray-50"
                                    >
                                        <Users className="h-4 w-4 shrink-0 text-gray-400" />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-semibold text-gray-900">
                                                {g.name}
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                {g.member_count} member
                                                {g.member_count === 1 ? "" : "s"}{" "}
                                                ({g.registered_count} registered)
                                                {" · "}
                                                {g.project_count} project
                                                {g.project_count === 1 ? "" : "s"}
                                            </p>
                                        </div>
                                        <Trash2
                                            className="h-4 w-4 text-gray-300 hover:text-red-600"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (
                                                    confirm(
                                                        `Delete "${g.name}"? All its project access is revoked immediately.`,
                                                    )
                                                )
                                                    void deleteGroup(g.id).then(
                                                        refresh,
                                                    );
                                            }}
                                        />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </>
            ) : (
                <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
                    <div className="mb-3 flex items-center justify-between">
                        <button
                            onClick={() => {
                                setOpenId(null);
                                void refresh();
                            }}
                            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900"
                        >
                            <ArrowLeft className="h-4 w-4" /> All groups
                        </button>
                        <h2 className="text-sm font-semibold text-gray-900">
                            {openGroupMeta?.name}
                        </h2>
                    </div>

                    <label className="mb-1 block text-xs font-medium text-gray-700">
                        Add members — paste emails (one per line, or separated
                        by commas / semicolons)
                    </label>
                    <textarea
                        value={emailBlob}
                        onChange={(e) => setEmailBlob(e.target.value)}
                        rows={4}
                        placeholder={"z1234567@ad.unsw.edu.au\nz7654321@ad.unsw.edu.au"}
                        className="mb-2 w-full rounded-md border border-gray-200 px-3 py-2 font-mono text-xs outline-none focus:border-gray-400"
                    />
                    <div className="mb-4 flex items-center gap-3">
                        <button
                            onClick={() => void handleImport()}
                            disabled={!emailBlob.trim() || busy}
                            className="rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-40"
                        >
                            {busy ? "Adding…" : "Add to group"}
                        </button>
                        {importResult && (
                            <p className="text-xs text-gray-600">
                                {importResult}
                            </p>
                        )}
                    </div>

                    {detailLoading ? (
                        <div className="flex justify-center p-8">
                            <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
                        </div>
                    ) : (
                        <>
                            {grants.length > 0 && (
                                <p className="mb-3 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">
                                    Access:{" "}
                                    {grants
                                        .map(
                                            (g) =>
                                                `${g.project_name ?? g.project_id} (${g.role})`,
                                        )
                                        .join(" · ")}
                                    {" — "}manage from the project&apos;s
                                    Members &amp; access modal.
                                </p>
                            )}
                            <div className="mb-4 rounded-lg border border-gray-100 p-3">
                                <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-gray-700">
                                    <Briefcase className="h-3.5 w-3.5" />{" "}
                                    Kendry &amp; Slate matters
                                </div>
                                {matters.length > 0 ? (
                                    <ul className="mb-2 space-y-1">
                                        {matters.map((m) => (
                                            <li
                                                key={m.matter_id}
                                                className="flex items-center gap-2 rounded-lg border border-gray-100 px-3 py-1.5"
                                            >
                                                <span className="min-w-0 flex-1 truncate text-sm text-gray-800">
                                                    {m.title}
                                                </span>
                                                {m.status && (
                                                    <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500">
                                                        {m.status}
                                                    </span>
                                                )}
                                                <button
                                                    onClick={() =>
                                                        void handleRemoveMatter(
                                                            m.matter_id,
                                                        )
                                                    }
                                                    disabled={matterBusy}
                                                    className="shrink-0 text-gray-300 hover:text-red-600 disabled:opacity-40"
                                                    title="Unassign from this group"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="mb-2 text-xs text-gray-400">
                                        No matters assigned — students in
                                        this group won&apos;t see any work in
                                        Kendry &amp; Slate yet.
                                    </p>
                                )}
                                <div className="flex items-center gap-2">
                                    <select
                                        value={selectedMatterId}
                                        onChange={(e) =>
                                            setSelectedMatterId(
                                                e.target.value,
                                            )
                                        }
                                        className="min-w-0 flex-1 rounded-md border border-gray-200 px-2 py-1.5 text-xs outline-none focus:border-gray-400"
                                    >
                                        <option value="">
                                            Assign a matter…
                                        </option>
                                        {mattersCatalog
                                            .filter(
                                                (m) =>
                                                    !matters.some(
                                                        (gm) =>
                                                            gm.matter_id ===
                                                            m.id,
                                                    ),
                                            )
                                            .map((m) => (
                                                <option
                                                    key={m.id}
                                                    value={m.id}
                                                >
                                                    {m.title}
                                                </option>
                                            ))}
                                    </select>
                                    <button
                                        onClick={() => void handleAddMatter()}
                                        disabled={
                                            !selectedMatterId || matterBusy
                                        }
                                        className="shrink-0 rounded-md border border-gray-300 px-2.5 py-1.5 text-xs font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-40"
                                    >
                                        Assign
                                    </button>
                                </div>
                                {matterResult && (
                                    <p className="mt-1.5 text-xs text-gray-600">
                                        {matterResult}
                                    </p>
                                )}
                            </div>
                            {members.length > 0 && (
                                <div className="mb-3 flex items-center gap-3">
                                    <button
                                        onClick={() => void handleInvite()}
                                        disabled={busy || pendingCount === 0}
                                        className="flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-40"
                                    >
                                        <Mail className="h-4 w-4" />
                                        {pendingCount === 0
                                            ? "All members have accounts"
                                            : `Email invites to ${pendingCount} pending member${pendingCount === 1 ? "" : "s"}`}
                                    </button>
                                    <button
                                        onClick={() => void handleInvite(true)}
                                        disabled={busy}
                                        title="Re-send to every member, including those already marked as registered. Use if invitation links were consumed by a mail scanner before recipients clicked them."
                                        className="rounded-md px-2 py-1.5 text-sm text-gray-500 underline-offset-2 hover:text-gray-800 hover:underline disabled:opacity-40"
                                    >
                                        Re-send to all
                                    </button>
                                    {inviteResult && (
                                        <p className="text-xs text-gray-600">
                                            {inviteResult}
                                        </p>
                                    )}
                                </div>
                            )}
                            <ul className="max-h-96 space-y-1 overflow-y-auto">
                                {members.map((m) => (
                                    <li
                                        key={m.id}
                                        className="flex items-center gap-2 rounded-lg border border-gray-100 px-3 py-1.5"
                                    >
                                        {m.registered ? (
                                            <CheckCircle2
                                                className="h-3.5 w-3.5 shrink-0 text-green-600"
                                                aria-label="Registered"
                                            />
                                        ) : (
                                            <Clock
                                                className="h-3.5 w-3.5 shrink-0 text-amber-500"
                                                aria-label="Not registered"
                                            />
                                        )}
                                        <span className="min-w-0 flex-1 truncate text-sm text-gray-800">
                                            {m.email}
                                            {m.display_name && (
                                                <span className="ml-1.5 text-xs text-gray-400">
                                                    {m.display_name}
                                                </span>
                                            )}
                                        </span>
                                        {/* Registration status. For registered
                                            students we deliberately show only
                                            this — no invitation detail. */}
                                        {m.registered ? (
                                            <span className="shrink-0 rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-medium text-green-700">
                                                Registered
                                            </span>
                                        ) : (
                                            <span className="flex shrink-0 items-center gap-1.5">
                                                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                                                    Not registered
                                                </span>
                                                {m.invited ? (
                                                    <span
                                                        className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700"
                                                        title={
                                                            m.invited_at
                                                                ? `Invitation sent ${new Date(m.invited_at).toLocaleString()}`
                                                                : "Invitation sent"
                                                        }
                                                    >
                                                        Invited
                                                        {m.invited_at
                                                            ? ` ${new Date(m.invited_at).toLocaleDateString()}`
                                                            : ""}
                                                    </span>
                                                ) : (
                                                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500">
                                                        Not invited
                                                    </span>
                                                )}
                                            </span>
                                        )}
                                        <button
                                            onClick={() =>
                                                openId &&
                                                void removeGroupMember(
                                                    openId,
                                                    m.id,
                                                ).then(() => openGroup(openId))
                                            }
                                            className="shrink-0 text-gray-300 hover:text-red-600"
                                            title="Remove from group"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    </li>
                                ))}
                                {members.length === 0 && (
                                    <li className="p-4 text-center text-xs text-gray-400">
                                        No members yet — paste the class list
                                        above.
                                    </li>
                                )}
                            </ul>
                            {members.length > 0 && (
                                <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-400">
                                    <span className="inline-flex items-center gap-1">
                                        <CheckCircle2 className="h-3 w-3 text-green-600" />
                                        Registered — invitation detail hidden
                                    </span>
                                    <span className="inline-flex items-center gap-1">
                                        <Clock className="h-3 w-3 text-amber-500" />
                                        Not registered — shows whether/when an
                                        email invite was sent
                                    </span>
                                </p>
                            )}
                        </>
                    )}
                </div>
            )}
            </div>
        </div>
    );
}
