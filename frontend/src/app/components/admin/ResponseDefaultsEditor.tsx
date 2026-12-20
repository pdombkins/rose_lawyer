"use client";

/**
 * F4 — edit a response-style default: for the organisation, for one student
 * group, or for every group the instructor created. Shared by Admin and
 * Admin → Student groups.
 */

import { useEffect, useState } from "react";
import {
    adminGetSettings,
    adminUpdateSettings,
    setAllGroupsResponseDefaults,
    setGroupResponseDefaults,
    type UserGroup,
} from "@/app/lib/roseApi";
import { RESPONSE_LANGUAGES, RESPONSE_STYLE_FIELDS, languageLabel, styleLabel, type ResponseDefaults } from "@/app/lib/responseStyleOptions";

export function ResponseDefaultsEditor({
    initial,
    initialLocked = false,
    showLock = false,
    onSave,
    saveLabel = "Save",
}: {
    initial: ResponseDefaults | null | undefined;
    initialLocked?: boolean;
    showLock?: boolean;
    onSave: (defaults: ResponseDefaults, locked: boolean) => Promise<unknown>;
    saveLabel?: string;
}) {
    const [language, setLanguage] = useState(initial?.language ?? "");
    const [style, setStyle] = useState<Record<string, string>>(initial?.style ?? {});
    const [locked, setLocked] = useState(initialLocked);
    const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
    const select = "h-8 rounded-md border border-gray-200 bg-white px-2 text-xs outline-none focus:border-gray-400";

    return (
        <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
                <select className={select} value={language} onChange={(e) => { setLanguage(e.target.value); setState("idle"); }} aria-label="Language">
                    <option value="">Language: not set</option>
                    {RESPONSE_LANGUAGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                {RESPONSE_STYLE_FIELDS.map((f) => (
                    <select
                        key={f.key}
                        className={select}
                        value={style[f.key] ?? ""}
                        aria-label={f.label}
                        onChange={(e) => {
                            const next = { ...style };
                            if (e.target.value) next[f.key] = e.target.value;
                            else delete next[f.key];
                            setStyle(next);
                            setState("idle");
                        }}
                    >
                        <option value="">{f.label}: not set</option>
                        {f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
                {showLock && (
                    <label className="inline-flex items-center gap-1.5 text-xs text-gray-700">
                        <input type="checkbox" checked={locked} onChange={(e) => { setLocked(e.target.checked); setState("idle"); }} className="h-3.5 w-3.5 accent-gray-900" />
                        Lock — students can&apos;t change it
                    </label>
                )}
                <button
                    type="button"
                    disabled={state === "saving"}
                    onClick={() => {
                        setState("saving");
                        void onSave({ language: language || null, style: Object.keys(style).length ? style : null }, locked)
                            .then(() => setState("saved"))
                            .catch(() => setState("error"));
                    }}
                    className="rounded-md bg-gray-900 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"
                >
                    {state === "saving" ? "Saving…" : state === "saved" ? "Saved" : saveLabel}
                </button>
                {state === "error" && <span className="text-xs text-red-600">Could not save — try again.</span>}
            </div>
        </div>
    );
}

/** F4 — Admin: organisation default (applies where no class default is set). */
export function OrgResponseDefaults() {
    const [loaded, setLoaded] = useState<{ value: ResponseDefaults | null } | null>(null);
    useEffect(() => {
        let live = true;
        void adminGetSettings()
            .then((s) => { if (live) setLoaded({ value: s.responseDefaults ?? null }); })
            .catch(() => { if (live) setLoaded({ value: null }); });
        return () => { live = false; };
    }, []);
    return (
        <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
            <h2 className="mb-2 text-sm font-semibold text-gray-900">Response style — organisation default</h2>
            <p className="mb-3 text-sm text-gray-500">
                Used when neither the user nor their student group has chosen. Class defaults are set on Student groups.
                With nothing set here, Rose writes in English (Australia).
            </p>
            {loaded && (
                <ResponseDefaultsEditor
                    initial={loaded.value}
                    onSave={(defaults) => adminUpdateSettings({ responseDefaults: defaults })}
                />
            )}
        </div>
    );
}

/** F4 — Student groups: a class default for one group or all of them. */
export function GroupResponseDefaults({
    groups,
    onSaved,
}: {
    groups: UserGroup[];
    onSaved: () => void;
}) {
    const [target, setTarget] = useState<string>("all");
    const group = groups.find((g) => g.id === target) ?? null;
    const describe = (g: UserGroup) => {
        const d = g.response_defaults;
        if (!d || (!d.language && !d.style)) return "no default";
        const parts = [d.language ? languageLabel(d.language) : null, ...Object.entries(d.style ?? {}).map(([k, v]) => styleLabel(k, v))].filter(Boolean);
        return `${parts.join(", ")}${g.response_locked ? " · locked" : ""}`;
    };
    return (
        <div className="mb-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-gray-900">Class response style</h2>
                <select
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    className="h-8 rounded-md border border-gray-200 bg-white px-2 text-xs"
                    aria-label="Which group"
                >
                    <option value="all">All my groups</option>
                    {groups.map((g) => <option key={g.id} value={g.id}>{g.name} — {describe(g)}</option>)}
                </select>
            </div>
            <p className="mb-3 text-xs text-gray-500">
                Applies to students who leave a setting on &ldquo;Class default&rdquo;. Locking makes it apply to everyone in the group.
            </p>
            <ResponseDefaultsEditor
                key={target}
                initial={group?.response_defaults ?? null}
                initialLocked={group?.response_locked ?? false}
                showLock
                saveLabel={group ? "Save for this group" : "Apply to all my groups"}
                onSave={async (defaults, locked) => {
                    if (group) await setGroupResponseDefaults(group.id, defaults, locked);
                    else await setAllGroupsResponseDefaults(defaults, locked);
                    onSaved();
                }}
            />
        </div>
    );
}
