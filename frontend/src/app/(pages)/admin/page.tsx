"use client";

import { OrgResponseDefaults } from "@/app/components/admin/ResponseDefaultsEditor";
import { SimulationPanel } from "@/app/components/admin/SimulationPanel";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
    Users,
    Mail,
    Trash2,
    UserPlus,
    Clock,
    CheckCircle2,
    XCircle,
    ShieldCheck,
    DollarSign,
    ChevronDown,
    ChevronUp,
    Scale,
    Cpu,
    Check,
} from "lucide-react";
import { useUserProfile } from "@/app/contexts/UserProfileContext";
import { useAuth } from "@/app/contexts/AuthContext";
import { LoadMoreSentinel } from "@/app/components/shared/LoadMoreSentinel";
import {
    SETTINGS_MODELS,
    type ModelOption,
} from "@/app/components/assistant/ModelToggle";
import {
    adminListUsers,
    adminRemoveUser,
    adminInviteUser,
    adminListInvitations,
    adminRevokeInvitation,
    adminGetCosts,
    adminGetSettings,
    adminResetUserMfa,
    adminUpdateSettings,
    adminGetProjectContexts,
    adminSetProjectContext,
    adminGetEmailStatus,
    adminSendTestEmail,
    type AdminUser,
    type AdminInvitation,
    type AdminCostTotals,
    type AdminCostLineItem,
    type AdminProjectContext,
    type AdminEmailStatus,
    RoseApiError,
} from "@/app/lib/roseApi";

function formatDate(iso: string | null | undefined): string {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("en-AU", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function StatusBadge({ confirmed }: { confirmed: boolean }) {
    return confirmed ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">
            <CheckCircle2 className="h-3 w-3" />
            Active
        </span>
    ) : (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20">
            <Clock className="h-3 w-3" />
            Pending
        </span>
    );
}

export default function AdminPage() {
    const router = useRouter();
    const { profile, loading: profileLoading } = useUserProfile();
    // The signed-in account's own id — the one user nobody may remove. The
    // profile payload carries no id, so it comes from the auth session.
    const { user: signedInUser } = useAuth();
    const signedInUserId = signedInUser?.id ?? null;

    const [users, setUsers] = useState<AdminUser[]>([]);
    const [invitations, setInvitations] = useState<AdminInvitation[]>([]);
    const [loadingData, setLoadingData] = useState(true);

    const [inviteEmail, setInviteEmail] = useState("");
    const [inviting, setInviting] = useState(false);
    const [inviteStatus, setInviteStatus] = useState<{
        type: "success" | "error";
        message: string;
    } | null>(null);

    const [removingId, setRemovingId] = useState<string | null>(null);
    const [confirmRemove, setConfirmRemove] = useState<AdminUser | null>(null);
    const [revokingId, setRevokingId] = useState<string | null>(null);

    const [costTotals, setCostTotals] = useState<AdminCostTotals | null>(null);
    const [costLineItems, setCostLineItems] = useState<AdminCostLineItem[]>([]);
    const [showCostDetails, setShowCostDetails] = useState(false);
    const [loadingCosts, setLoadingCosts] = useState(false);
    const [loadingMoreCosts, setLoadingMoreCosts] = useState(false);
    const [hasMoreCosts, setHasMoreCosts] = useState(false);

    const [emailStatus, setEmailStatus] = useState<AdminEmailStatus | null>(null);
    const [testEmailTo, setTestEmailTo] = useState("");
    const [sendingTestEmail, setSendingTestEmail] = useState(false);
    const [testEmailResult, setTestEmailResult] = useState<{
        type: "success" | "error";
        message: string;
    } | null>(null);

    const [jadeApproved, setJadeApproved] = useState<boolean | null>(null);
    // 27 Dec 2026 — require an authenticator app for every account.
    const [mfaRequired, setMfaRequired] = useState<boolean | null>(null);
    const [savingMfa, setSavingMfa] = useState(false);
    const [mfaError, setMfaError] = useState<string | null>(null);
    const [resettingMfaId, setResettingMfaId] = useState<string | null>(null);
    const [orgContext, setOrgContext] = useState("");
    const [orgContextSaving, setOrgContextSaving] = useState(false);
    const [orgContextSaved, setOrgContextSaved] = useState(false);
    const [savingJade, setSavingJade] = useState(false);

    // Student model access — site-wide allow-list for student-group members.
    // Null = unrestricted (every model shown).
    const [studentAllowedModels, setStudentAllowedModels] = useState<
        string[] | null
    >(null);
    const [savingModels, setSavingModels] = useState(false);

    // Per-project organisational context
    const [projectContexts, setProjectContexts] = useState<
        AdminProjectContext[]
    >([]);
    const [selectedProjectId, setSelectedProjectId] = useState("");
    const [projectContextText, setProjectContextText] = useState("");
    const [projectContextSaving, setProjectContextSaving] = useState(false);
    const [projectContextSaved, setProjectContextSaved] = useState(false);

    // Redirect if not admin
    useEffect(() => {
        if (!profileLoading && profile && !profile.isAdmin) {
            router.push("/assistant");
        }
    }, [profile, profileLoading, router]);

    const loadData = useCallback(async () => {
        setLoadingData(true);
        try {
            const [usersData, invitationsData, settingsData, projectCtx, emailStatusData] =
                await Promise.all([
                    adminListUsers(),
                    adminListInvitations(),
                    adminGetSettings(),
                    adminGetProjectContexts().catch(() => []),
                    adminGetEmailStatus().catch(() => null),
                ]);
            setUsers(usersData);
            setInvitations(invitationsData);
            setJadeApproved(settingsData.jadeAccessApproved);
            setMfaRequired(settingsData.mfaRequired === true);
            setOrgContext(
                (settingsData as { orgContext?: string }).orgContext ?? "",
            );
            setStudentAllowedModels(settingsData.studentAllowedModels ?? null);
            setProjectContexts(projectCtx);
            setEmailStatus(emailStatusData);
        } catch {
            // swallow — errors shown inline
        } finally {
            setLoadingData(false);
        }
    }, []);

    const loadCosts = useCallback(async () => {
        setLoadingCosts(true);
        try {
            const data = await adminGetCosts(200, 0);
            setCostTotals(data.totals);
            setCostLineItems(data.lineItems);
            setHasMoreCosts(data.lineItems.length >= 200);
        } catch {
            // swallow
        } finally {
            setLoadingCosts(false);
        }
    }, []);

    const loadMoreCosts = useCallback(async () => {
        setLoadingMoreCosts(true);
        try {
            const data = await adminGetCosts(200, costLineItems.length);
            setCostLineItems((prev) => [...prev, ...data.lineItems]);
            setHasMoreCosts(data.lineItems.length >= 200);
        } catch {
            setHasMoreCosts(false);
        } finally {
            setLoadingMoreCosts(false);
        }
    }, [costLineItems.length]);

    useEffect(() => {
        if (profile?.isAdmin) {
            loadData();
            loadCosts();
        }
    }, [profile?.isAdmin, loadData, loadCosts]);

    const handleInvite = async (e: React.FormEvent) => {
        e.preventDefault();
        const email = inviteEmail.trim().toLowerCase();
        if (!email) return;

        setInviting(true);
        setInviteStatus(null);
        try {
            await adminInviteUser(email);
            setInviteStatus({
                type: "success",
                message: `Invitation sent to ${email}.`,
            });
            setInviteEmail("");
            // Refresh invitations list
            const updated = await adminListInvitations();
            setInvitations(updated);
        } catch (err) {
            const msg =
                err instanceof RoseApiError
                    ? err.message
                    : "Failed to send invitation. Please try again.";
            setInviteStatus({ type: "error", message: msg });
        } finally {
            setInviting(false);
        }
    };

    const handleRemoveUser = async (user: AdminUser) => {
        setRemovingId(user.id);
        setConfirmRemove(null);
        try {
            await adminRemoveUser(user.id);
            setUsers((prev) => prev.filter((u) => u.id !== user.id));
        } catch (err) {
            const msg =
                err instanceof RoseApiError ? err.message : "Failed to remove user.";
            alert(msg);
        } finally {
            setRemovingId(null);
        }
    };

    const handleToggleJade = async (next: boolean) => {
        if (savingJade || next === jadeApproved) return;
        setSavingJade(true);
        const previous = jadeApproved;
        setJadeApproved(next); // optimistic
        try {
            const res = await adminUpdateSettings({ jadeAccessApproved: next });
            setJadeApproved(res.jadeAccessApproved);
        } catch {
            setJadeApproved(previous); // revert on failure
        } finally {
            setSavingJade(false);
        }
    };

    const handleToggleMfa = async (next: boolean) => {
        if (savingMfa || next === mfaRequired) return;
        if (
            next &&
            !window.confirm(
                "Require an authenticator app for every account? Anyone without one will be asked to set it up at their next sign-in, and Kendry & Slate will need it too.",
            )
        )
            return;
        setSavingMfa(true);
        setMfaError(null);
        try {
            const res = await adminUpdateSettings({ mfaRequired: next });
            setMfaRequired(res.mfaRequired === true);
        } catch (e) {
            setMfaError(e instanceof Error ? e.message : "Could not change the setting.");
        } finally {
            setSavingMfa(false);
        }
    };

    const handleResetMfa = async (user: AdminUser) => {
        if (
            !window.confirm(
                `Reset ${user.email}'s authenticator? They will set up a new one at their next sign-in.`,
            )
        )
            return;
        setResettingMfaId(user.id);
        try {
            await adminResetUserMfa(user.id);
            setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, mfaEnrolled: false } : u)));
        } catch (e) {
            window.alert(e instanceof Error ? e.message : "Could not reset MFA.");
        } finally {
            setResettingMfaId(null);
        }
    };

    const handleToggleModel = async (modelId: string) => {
        if (savingModels) return;
        const current = studentAllowedModels ?? [];
        const next = current.includes(modelId)
            ? current.filter((id) => id !== modelId)
            : [...current, modelId];
        setSavingModels(true);
        const previous = studentAllowedModels;
        setStudentAllowedModels(next.length > 0 ? next : null); // optimistic
        try {
            const res = await adminUpdateSettings({
                studentAllowedModels: next,
            });
            setStudentAllowedModels(res.studentAllowedModels ?? null);
        } catch {
            setStudentAllowedModels(previous); // revert on failure
        } finally {
            setSavingModels(false);
        }
    };

    const handleClearModelRestriction = async () => {
        if (savingModels || studentAllowedModels === null) return;
        setSavingModels(true);
        const previous = studentAllowedModels;
        setStudentAllowedModels(null); // optimistic
        try {
            const res = await adminUpdateSettings({
                studentAllowedModels: null,
            });
            setStudentAllowedModels(res.studentAllowedModels ?? null);
        } catch {
            setStudentAllowedModels(previous);
        } finally {
            setSavingModels(false);
        }
    };

    const handleSendTestEmail = async () => {
        if (sendingTestEmail) return;
        setSendingTestEmail(true);
        setTestEmailResult(null);
        try {
            const res = await adminSendTestEmail(testEmailTo.trim() || undefined);
            setTestEmailResult({
                type: "success",
                message: `Sent to ${res.to}. Check that inbox (and spam folder) to confirm delivery.`,
            });
        } catch (err) {
            const msg =
                err instanceof RoseApiError
                    ? err.message
                    : "Failed to send test email.";
            setTestEmailResult({ type: "error", message: msg });
        } finally {
            setSendingTestEmail(false);
        }
    };

    const handleSelectProjectForContext = (projectId: string) => {
        setSelectedProjectId(projectId);
        setProjectContextSaved(false);
        const proj = projectContexts.find((p) => p.id === projectId);
        setProjectContextText(proj?.context ?? "");
    };

    const handleSaveProjectContext = async () => {
        if (!selectedProjectId || projectContextSaving) return;
        setProjectContextSaving(true);
        setProjectContextSaved(false);
        try {
            const updated = await adminSetProjectContext(
                selectedProjectId,
                projectContextText,
            );
            setProjectContexts((prev) =>
                prev.map((p) =>
                    p.id === updated.id
                        ? { ...p, context: updated.context }
                        : p,
                ),
            );
            setProjectContextSaved(true);
        } catch {
            // swallow — best-effort
        } finally {
            setProjectContextSaving(false);
        }
    };

    const handleRevokeInvitation = async (id: string) => {
        setRevokingId(id);
        try {
            await adminRevokeInvitation(id);
            setInvitations((prev) => prev.filter((i) => i.id !== id));
        } catch {
            // swallow
        } finally {
            setRevokingId(null);
        }
    };

    if (profileLoading || (!profile?.isAdmin && loadingData)) {
        return (
            <div className="flex h-full items-center justify-center">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-gray-700" />
            </div>
        );
    }

    if (!profile?.isAdmin) return null;

    return (
        <div className="h-full overflow-y-auto bg-gray-50/80">
            <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
                {/* Header */}
                <div className="mb-8 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-gray-200">
                        <ShieldCheck className="h-5 w-5 text-gray-700" />
                    </div>
                    <div>
                        <h1 className="text-xl font-semibold text-gray-900">
                            Collaboration Portal
                        </h1>
                        <p className="text-sm text-gray-500">
                            Manage who has access to this Rose instance
                        </p>
                    </div>
                </div>

                {/* New admin surfaces (C004/C019/C033) */}
                <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {[
                        ["/admin/analytics", "Command Center", "Adoption analytics, spend, cohorts"],
                        ["/admin/audit", "Audit trail", "Every tool call and access event"],
                        ["/admin/documents", "Documents", "Share Library documents to projects centrally"],
                        ["/admin/groups", "Student groups", "Bulk-invite a class, manage access as a group"],
                    ].map(([href, title, desc]) => (
                        <a
                            key={href}
                            href={href}
                            className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200 transition-colors hover:bg-gray-50"
                        >
                            <p className="text-sm font-semibold text-gray-900">
                                {title}
                            </p>
                            <p className="mt-0.5 text-xs text-gray-500">
                                {desc}
                            </p>
                        </a>
                    ))}
                </div>

                {/* C033 — organisation-wide context */}
                <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
                    <h2 className="mb-2 text-sm font-semibold text-gray-900">
                        Organisation context
                    </h2>
                    <p className="mb-2 text-sm text-gray-500">
                        Applied to every user&apos;s drafting, review and
                        redline prompts (e.g. standard negotiation positions,
                        house style).
                    </p>
                    <textarea
                        value={orgContext}
                        onChange={(e) => setOrgContext(e.target.value)}
                        rows={4}
                        placeholder="e.g. We are a university legal clinic acting for community clients; prefer plain-English drafting; NSW governing law unless instructed otherwise…"
                        className="w-full resize-y rounded-md border border-gray-200 p-3 text-sm outline-none focus:border-gray-400"
                    />
                    <button
                        onClick={() => {
                            setOrgContextSaving(true);
                            void adminUpdateSettings({ orgContext })
                                .then(() => setOrgContextSaved(true))
                                .finally(() => setOrgContextSaving(false));
                        }}
                        disabled={orgContextSaving}
                        className="mt-2 rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-40"
                    >
                        {orgContextSaving
                            ? "Saving…"
                            : orgContextSaved
                              ? "Saved"
                              : "Save context"}
                    </button>
                </div>

                <OrgResponseDefaults />

                {/* Per-project context */}
                <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
                    <h2 className="mb-2 text-sm font-semibold text-gray-900">
                        Per-project context
                    </h2>
                    <p className="mb-3 text-sm text-gray-500">
                        A separate context for a specific project, injected into
                        that project&apos;s chats and agent runs in addition to
                        the organisation context above.
                    </p>
                    <select
                        value={selectedProjectId}
                        onChange={(e) =>
                            handleSelectProjectForContext(e.target.value)
                        }
                        className="mb-3 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-gray-400"
                    >
                        <option value="">Select a project…</option>
                        {projectContexts.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.name}
                                {p.context?.trim() ? "  ✓" : ""}
                            </option>
                        ))}
                    </select>
                    {selectedProjectId && (
                        <>
                            <textarea
                                value={projectContextText}
                                onChange={(e) => {
                                    setProjectContextText(e.target.value);
                                    setProjectContextSaved(false);
                                }}
                                rows={4}
                                placeholder="e.g. This matter is a mock M&A acquisition for teaching; NSW governing law; treat all parties as fictional…"
                                className="w-full resize-y rounded-md border border-gray-200 p-3 text-sm outline-none focus:border-gray-400"
                            />
                            <button
                                onClick={() => void handleSaveProjectContext()}
                                disabled={projectContextSaving}
                                className="mt-2 rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-40"
                            >
                                {projectContextSaving
                                    ? "Saving…"
                                    : projectContextSaved
                                      ? "Saved"
                                      : "Save project context"}
                            </button>
                        </>
                    )}
                </div>

                {/* Legal research — citation verification source */}
                <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
                    <div className="mb-3 flex items-center gap-2">
                        <Scale className="h-4 w-4 text-gray-500" />
                        <h2 className="text-sm font-semibold text-gray-900">
                            Legal research — citation verification
                        </h2>
                    </div>
                    <p className="text-sm text-gray-700">
                        Have you obtained approval from Jade.io to access their
                        platform via this tool?
                    </p>
                    <div className="mt-3 inline-flex rounded-lg border border-gray-200 p-0.5">
                        {([false, true] as const).map((optYes) => {
                            const active = jadeApproved === optYes;
                            return (
                                <button
                                    key={optYes ? "yes" : "no"}
                                    onClick={() => handleToggleJade(optYes)}
                                    disabled={savingJade || jadeApproved === null}
                                    className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                                        active
                                            ? "bg-gray-900 text-white"
                                            : "text-gray-600 hover:bg-gray-100"
                                    } disabled:opacity-50`}
                                >
                                    {optYes ? "Yes" : "No"}
                                </button>
                            );
                        })}
                    </div>
                    <p className="mt-3 text-xs text-gray-500">
                        {jadeApproved
                            ? "Citations are verified automatically via Jade.io, falling back to human verification on AustLII only if Jade.io fails."
                            : "Default: citations are verified by you on AustLII (opens in a new tab for you to search). No automated Jade.io access is used."}
                    </p>
                </div>

                {/* 27 Dec 2026 — require MFA for every account */}
                <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
                    <div className="mb-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4 text-gray-500" />
                            <h2 className="text-sm font-semibold text-gray-900">
                                Require an authenticator app for everyone
                            </h2>
                        </div>
                        <span className="text-xs text-gray-400">
                            {users.filter((u) => u.mfaEnrolled).length} of {users.length} set up
                        </span>
                    </div>
                    <div className="inline-flex rounded-lg bg-gray-50 p-1 ring-1 ring-gray-200">
                        {([false, true] as const).map((optYes) => {
                            const active = mfaRequired === optYes;
                            return (
                                <button
                                    key={optYes ? "yes" : "no"}
                                    onClick={() => handleToggleMfa(optYes)}
                                    disabled={savingMfa || mfaRequired === null}
                                    className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                                        active ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-100"
                                    } disabled:opacity-50`}
                                >
                                    {optYes ? "Yes" : "No"}
                                </button>
                            );
                        })}
                    </div>
                    <p className="mt-3 text-xs text-gray-500">
                        {mfaRequired
                            ? "Every account must use an authenticator app (Microsoft Authenticator recommended). Anyone without one sets it up at their next sign-in; Kendry & Slate data also needs a verified session."
                            : "Off: only users who chose it in Account → Security use an authenticator app. To switch this on, first set up an authenticator on your own account and sign in with it."}
                    </p>
                    {mfaError && <p className="mt-2 text-xs text-red-600">{mfaError}</p>}
                </div>

                {/* 28 Dec 2026 — simulated case-study email, week by week */}
                <SimulationPanel />

                {/* Student model access — site-wide model allow-list for
                    every member of any student group */}
                <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
                    <div className="mb-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <Cpu className="h-4 w-4 text-gray-500" />
                            <h2 className="text-sm font-semibold text-gray-900">
                                Student model access
                            </h2>
                        </div>
                        {studentAllowedModels !== null && (
                            <button
                                onClick={() => void handleClearModelRestriction()}
                                disabled={savingModels}
                                className="text-xs font-medium text-gray-500 hover:text-gray-800 disabled:opacity-50"
                            >
                                Remove restriction
                            </button>
                        )}
                    </div>
                    <p className="mb-3 text-sm text-gray-500">
                        Limit which models are available to everyone who is a
                        member of a student group (instructors are never
                        restricted). Tick the models students may use; leave
                        all unticked for no restriction (every model
                        available, the default).
                    </p>
                    <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                        {(
                            ["Anthropic", "Google", "OpenAI", "Moonshot"] as const
                        ).map((group) => {
                            const items = SETTINGS_MODELS.filter(
                                (m: ModelOption) => m.group === group,
                            );
                            if (items.length === 0) return null;
                            return (
                                <div key={group}>
                                    <p className="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-gray-400">
                                        {group}
                                    </p>
                                    <div className="space-y-1">
                                        {items.map((m) => {
                                            const checked =
                                                studentAllowedModels?.includes(
                                                    m.id,
                                                ) ?? false;
                                            return (
                                                <button
                                                    key={m.id}
                                                    onClick={() =>
                                                        void handleToggleModel(m.id)
                                                    }
                                                    disabled={savingModels}
                                                    className="flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                                >
                                                    <span
                                                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                                            checked
                                                                ? "border-gray-900 bg-gray-900 text-white"
                                                                : "border-gray-300 bg-white"
                                                        }`}
                                                    >
                                                        {checked && (
                                                            <Check className="h-3 w-3" />
                                                        )}
                                                    </span>
                                                    {m.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    <p className="mt-3 text-xs text-gray-500">
                        {studentAllowedModels === null
                            ? "No restriction — students see every model."
                            : `Students can use ${studentAllowedModels.length} of ${SETTINGS_MODELS.length} models.`}
                    </p>
                </div>

                {/* Email transport — Resend configuration + live test send */}
                <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
                    <div className="mb-3 flex items-center gap-2">
                        <Mail className="h-4 w-4 text-gray-500" />
                        <h2 className="text-sm font-semibold text-gray-900">
                            Email delivery
                        </h2>
                    </div>
                    {emailStatus ? (
                        <p className="text-sm text-gray-700">
                            {emailStatus.configured ? (
                                <>
                                    Resend is configured. Sending as{" "}
                                    <span className="font-medium">
                                        {emailStatus.fromAddress}
                                    </span>
                                    .
                                </>
                            ) : (
                                "Resend is not configured — set RESEND_API_KEY in backend/.env to enable group invitations and notifications."
                            )}
                        </p>
                    ) : (
                        <p className="text-sm text-gray-500">Loading…</p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        <input
                            type="email"
                            value={testEmailTo}
                            onChange={(e) => setTestEmailTo(e.target.value)}
                            placeholder="you@example.com (defaults to your own email)"
                            className="w-72 max-w-full rounded-md border border-gray-200 px-3 py-1.5 text-sm outline-none focus:border-gray-400"
                        />
                        <button
                            onClick={() => void handleSendTestEmail()}
                            disabled={sendingTestEmail || !emailStatus?.configured}
                            className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-40"
                        >
                            {sendingTestEmail ? "Sending…" : "Send test email"}
                        </button>
                    </div>
                    {testEmailResult && (
                        <p
                            className={`mt-2 text-xs ${
                                testEmailResult.type === "success"
                                    ? "text-green-700"
                                    : "text-red-600"
                            }`}
                        >
                            {testEmailResult.message}
                        </p>
                    )}
                </div>

                {/* Invite section */}
                <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
                    <div className="mb-4 flex items-center gap-2">
                        <UserPlus className="h-4 w-4 text-gray-500" />
                        <h2 className="text-sm font-semibold text-gray-900">
                            Invite someone
                        </h2>
                    </div>
                    <form onSubmit={handleInvite} className="flex gap-3">
                        <input
                            type="email"
                            value={inviteEmail}
                            onChange={(e) => setInviteEmail(e.target.value)}
                            placeholder="colleague@example.com"
                            disabled={inviting}
                            className="flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gray-200 disabled:opacity-60"
                        />
                        <button
                            type="submit"
                            disabled={inviting || !inviteEmail.trim()}
                            className="flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {inviting ? (
                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                            ) : (
                                <Mail className="h-4 w-4" />
                            )}
                            Send invitation
                        </button>
                    </form>
                    {inviteStatus && (
                        <div
                            className={`mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                                inviteStatus.type === "success"
                                    ? "bg-green-50 text-green-700"
                                    : "bg-red-50 text-red-700"
                            }`}
                        >
                            {inviteStatus.type === "success" ? (
                                <CheckCircle2 className="h-4 w-4 shrink-0" />
                            ) : (
                                <XCircle className="h-4 w-4 shrink-0" />
                            )}
                            {inviteStatus.message}
                        </div>
                    )}
                </div>

                {/* Pending invitations */}
                {invitations.length > 0 && (
                    <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
                        <div className="mb-4 flex items-center gap-2">
                            <Clock className="h-4 w-4 text-gray-500" />
                            <h2 className="text-sm font-semibold text-gray-900">
                                Pending invitations
                            </h2>
                            <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                                {invitations.length}
                            </span>
                        </div>
                        <ul className="divide-y divide-gray-100">
                            {invitations.map((inv) => (
                                <li
                                    key={inv.id}
                                    className="flex items-center justify-between gap-4 py-3"
                                >
                                    <div>
                                        <p className="text-sm font-medium text-gray-800">
                                            {inv.email}
                                        </p>
                                        <p className="text-xs text-gray-400">
                                            Invited {formatDate(inv.created_at)}
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => handleRevokeInvitation(inv.id)}
                                        disabled={revokingId === inv.id}
                                        className="text-xs text-gray-400 transition-colors hover:text-red-600 disabled:opacity-50"
                                        title="Revoke invitation"
                                    >
                                        {revokingId === inv.id ? "Revoking…" : "Revoke"}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Users list */}
                <div className="rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
                    <div className="flex items-center gap-2 border-b border-gray-100 px-6 py-4">
                        <Users className="h-4 w-4 text-gray-500" />
                        <h2 className="text-sm font-semibold text-gray-900">Users</h2>
                        {!loadingData && (
                            <span className="ml-auto rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500">
                                {users.length}
                            </span>
                        )}
                    </div>

                    {loadingData ? (
                        <div className="flex items-center justify-center py-12">
                            <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-200 border-t-gray-500" />
                        </div>
                    ) : users.length === 0 ? (
                        <p className="py-12 text-center text-sm text-gray-400">
                            No users yet
                        </p>
                    ) : (
                        <ul className="divide-y divide-gray-100">
                            {users.map((user) => (
                                <li
                                    key={user.id}
                                    className="flex items-center gap-4 px-6 py-4"
                                >
                                    {/* Avatar */}
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-medium text-gray-600 select-none">
                                        {(user.displayName ?? user.email)
                                            .charAt(0)
                                            .toUpperCase()}
                                    </div>

                                    {/* Info */}
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2">
                                            <p className="truncate text-sm font-medium text-gray-900">
                                                {user.displayName ?? user.email}
                                            </p>
                                            {user.isAdmin && (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
                                                    <ShieldCheck className="h-3 w-3" />
                                                    Admin
                                                </span>
                                            )}
                                            <StatusBadge confirmed={!!user.confirmedAt} />
                                        </div>
                                        {user.displayName && (
                                            <p className="truncate text-xs text-gray-400">
                                                {user.email}
                                            </p>
                                        )}
                                        <p className="text-xs text-gray-400">
                                            Joined {formatDate(user.createdAt)}
                                            {user.lastSignIn &&
                                                ` · Last active ${formatDate(user.lastSignIn)}`}
                                            {(user.storedKeyCount ?? 0) > 0 &&
                                                ` · ${user.storedKeyCount} API key${user.storedKeyCount === 1 ? "" : "s"}, ${user.keysLastUsed ? `last used ${formatDate(user.keysLastUsed)}` : "not used yet"}`}
                                        </p>
                                    </div>

                                    {/* 27 Dec 2026 — authenticator status + reset (lost phone). */}
                                    <span
                                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] ${
                                            user.mfaEnrolled ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"
                                        }`}
                                    >
                                        {user.mfaEnrolled ? "MFA set up" : "No MFA"}
                                    </span>
                                    {user.mfaEnrolled && user.id !== signedInUserId && (
                                        <button
                                            onClick={() => void handleResetMfa(user)}
                                            disabled={resettingMfaId === user.id}
                                            className="shrink-0 rounded-md px-2 py-1 text-xs text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50"
                                            title="Clear this user's authenticator so they can set up a new one"
                                        >
                                            {resettingMfaId === user.id ? "Resetting…" : "Reset MFA"}
                                        </button>
                                    )}
                                    {/* Remove.
                                        Gated on "not me", NOT on "not an
                                        admin". Hiding it for every admin left
                                        an admin account impossible to remove
                                        from the UI at all — which is how
                                        peter.dombkins@au.pwc.com became stuck:
                                        provisioned, never activated, and
                                        undeletable. The backend has always
                                        refused only self-deletion, so the
                                        frontend was the stricter of the two
                                        for no reason. */}
                                    {user.id !== signedInUserId && (
                                        <>
                                            {confirmRemove?.id === user.id ? (
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs text-gray-500">
                                                        Remove this user?
                                                    </span>
                                                    <button
                                                        onClick={() => handleRemoveUser(user)}
                                                        disabled={removingId === user.id}
                                                        className="rounded-md bg-red-600 px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
                                                    >
                                                        {removingId === user.id
                                                            ? "Removing…"
                                                            : "Yes, remove"}
                                                    </button>
                                                    <button
                                                        onClick={() => setConfirmRemove(null)}
                                                        className="rounded-md px-2 py-1 text-xs text-gray-400 transition-colors hover:text-gray-600"
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => setConfirmRemove(user)}
                                                    disabled={!!removingId}
                                                    className="shrink-0 rounded-lg p-2 text-gray-300 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                                                    title="Remove user"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            )}
                                        </>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <p className="mt-4 text-center text-xs text-gray-400">
                    To restrict sign-ups to invited users only, disable{" "}
                    <strong>Enable email signups</strong> in your Supabase Auth settings.
                </p>

                {/* Cost dashboard */}
                <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
                    <div className="mb-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <DollarSign className="h-4 w-4 text-gray-500" />
                            <h2 className="text-sm font-semibold text-gray-900">
                                Usage &amp; Costs (AUD)
                            </h2>
                        </div>
                        <button
                            onClick={loadCosts}
                            disabled={loadingCosts}
                            className="text-xs text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-40"
                        >
                            {loadingCosts ? "Loading…" : "Refresh"}
                        </button>
                    </div>

                    {costTotals ? (
                        <>
                            {/* KPI cards */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                                {[
                                    { label: "Total queries", value: costTotals.totalQueries.toLocaleString() },
                                    { label: "Total cost", value: `A$${costTotals.totalAud.toFixed(4)}` },
                                    { label: "Input tokens", value: (costTotals.totalInputTokens / 1000).toFixed(1) + "K" },
                                    { label: "Output tokens", value: (costTotals.totalOutputTokens / 1000).toFixed(1) + "K" },
                                ].map(({ label, value }) => (
                                    <div key={label} className="rounded-xl bg-gray-50 p-3">
                                        <p className="text-[11px] text-gray-500">{label}</p>
                                        <p className="text-base font-semibold text-gray-900 font-mono">{value}</p>
                                    </div>
                                ))}
                            </div>

                            {/* Toggle breakdown */}
                            <button
                                onClick={() => setShowCostDetails((v) => !v)}
                                className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 transition-colors"
                            >
                                {showCostDetails ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                                {showCostDetails ? "Hide" : "Show"} line-item breakdown
                            </button>

                            {showCostDetails && costLineItems.length > 0 && (
                                <div className="mt-3 overflow-x-auto rounded-xl border border-gray-100">
                                    <table className="min-w-full text-xs">
                                        <thead className="bg-gray-50 text-gray-500">
                                            <tr>
                                                <th className="px-3 py-2 text-left font-medium">Date</th>
                                                <th className="px-3 py-2 text-left font-medium">User</th>
                                                <th className="px-3 py-2 text-left font-medium">Model</th>
                                                <th className="px-3 py-2 text-left font-medium">Source</th>
                                                <th className="px-3 py-2 text-right font-medium">In tokens</th>
                                                <th className="px-3 py-2 text-right font-medium">Out tokens</th>
                                                <th className="px-3 py-2 text-right font-medium">Cost (AUD)</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-50">
                                            {costLineItems.map((item) => (
                                                <tr key={item.id} className="hover:bg-gray-50/50">
                                                    <td className="px-3 py-2 font-mono text-gray-500 whitespace-nowrap">
                                                        {new Date(item.created_at).toLocaleDateString("en-AU", { day: "numeric", month: "short" })}
                                                        {" "}
                                                        {new Date(item.created_at).toLocaleTimeString("en-AU", { hour: "2-digit", minute: "2-digit" })}
                                                    </td>
                                                    <td className="px-3 py-2 text-gray-700 max-w-[140px] truncate">{item.userEmail}</td>
                                                    <td className="px-3 py-2 font-mono text-gray-600 whitespace-nowrap">{item.model}</td>
                                                    <td className="px-3 py-2 text-gray-500 capitalize">{item.source}</td>
                                                    <td className="px-3 py-2 text-right font-mono text-gray-600">{item.input_tokens.toLocaleString()}</td>
                                                    <td className="px-3 py-2 text-right font-mono text-gray-600">{item.output_tokens.toLocaleString()}</td>
                                                    <td className="px-3 py-2 text-right font-mono font-medium text-gray-800">
                                                        A${item.cost_aud.toFixed(item.cost_aud < 0.001 ? 6 : 4)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    <LoadMoreSentinel
                                        hasMore={hasMoreCosts}
                                        loading={loadingMoreCosts}
                                        onLoadMore={loadMoreCosts}
                                    />
                                </div>
                            )}

                            {showCostDetails && costLineItems.length === 0 && (
                                <p className="mt-3 text-sm text-gray-400">No queries recorded yet.</p>
                            )}
                        </>
                    ) : loadingCosts ? (
                        <div className="flex items-center justify-center py-6">
                            <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-200 border-t-gray-600" />
                        </div>
                    ) : (
                        <p className="text-sm text-gray-400">No cost data available yet.</p>
                    )}
                </div>
            </div>
        </div>
    );
}
