"use client";

/** M14/F4 — response style and language; blank = the class default. */

import { useState } from "react";
import { useUserProfile } from "@/app/contexts/UserProfileContext";
import { updateUserProfile } from "@/app/lib/roseApi";
import { AccountSection } from "../AccountSection";
import { RESPONSE_LANGUAGES as LANGUAGES, RESPONSE_STYLE_FIELDS as STYLE, languageLabel, styleLabel } from "@/app/lib/responseStyleOptions";

type ResponseDefaultInfo = {
    language: string;
    style: Record<string, string>;
    source: "class" | "organisation" | "rose";
    groupName: string | null;
    locked: boolean;
};

export function ResponseStyleSection() {
    const { profile } = useUserProfile();
    const p = profile as unknown as {
        responseLanguage?: string | null;
        responseStyle?: Record<string, string>;
        responseDefault?: ResponseDefaultInfo | null;
    } | null;
    const def = p?.responseDefault ?? null;
    const locked = !!def?.locked;
    const [draftLanguage, setLanguage] = useState<string | null>(null);
    const [draftStyle, setStyle] = useState<Record<string, string> | null>(null);
    const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
    const language = draftLanguage ?? p?.responseLanguage ?? "";
    const style = draftStyle ?? p?.responseStyle ?? {};
    const defaultName = def?.source === "class" ? "Class default" : def?.source === "organisation" ? "Organisation default" : "Default";

    const save = (nextLanguage: string, nextStyle: Record<string, string>) => {
        setState("saving");
        void updateUserProfile({ responseLanguage: nextLanguage || null, responseStyle: nextStyle })
            .then(() => setState("saved"))
            .catch(() => setState("error"));
    };

    const select = "h-9 rounded-md border border-gray-200 bg-white px-2 text-sm outline-none focus:border-gray-400 disabled:opacity-60";

    return (
        <section className="space-y-3">
            <h2 className="text-2xl font-medium font-serif text-gray-900">Response style</h2>
            <AccountSection>
                <div className="space-y-4 px-4 py-5">
                    <p className="text-sm text-gray-500">
                        {locked
                            ? `Set by your instructor for ${def?.groupName ?? "your class"}.`
                            : `How Rose writes its answers to you. Anything left on “${defaultName}” follows ${def?.source === "class" ? `your class (${def.groupName})` : def?.source === "organisation" ? "the organisation setting" : "Rose's default"}.`}
                        {state === "saving" ? " Saving…" : state === "saved" ? " Saved." : state === "error" ? " Could not save — try again." : ""}
                    </p>
                    <label className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <span className="text-sm font-medium text-gray-900">Language</span>
                        <select
                            className={select}
                            disabled={locked}
                            value={locked ? "" : language}
                            onChange={(e) => { setLanguage(e.target.value); save(e.target.value, style); }}
                        >
                            <option value="">{defaultName} ({languageLabel(def?.language)})</option>
                            {LANGUAGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                        </select>
                    </label>
                    {STYLE.map((s) => {
                        const fallback = styleLabel(s.key, def?.style?.[s.key]);
                        return (
                            <label key={s.key} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-sm font-medium text-gray-900">{s.label}</span>
                                <select
                                    className={select}
                                    disabled={locked}
                                    value={locked ? "" : style[s.key] ?? ""}
                                    onChange={(e) => {
                                        const next = { ...style };
                                        if (e.target.value) next[s.key] = e.target.value;
                                        else delete next[s.key];
                                        setStyle(next);
                                        save(language, next);
                                    }}
                                >
                                    <option value="">{fallback ? `${defaultName} (${fallback})` : "No preference"}</option>
                                    {s.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                                </select>
                            </label>
                        );
                    })}
                </div>
            </AccountSection>
        </section>
    );
}

/** M15 — per-user dark mode. */
export function AppearanceSection() {
    const { profile } = useUserProfile();
    const saved = (profile as unknown as { darkMode?: boolean } | null)?.darkMode ?? false;
    const [draft, setDraft] = useState<boolean | null>(null);
    const dark = draft ?? saved;
    return (
        <section className="space-y-3">
            <h2 className="text-2xl font-medium font-serif text-gray-900">Appearance</h2>
            <AccountSection>
                <label className="flex items-center justify-between gap-3 px-4 py-5">
                    <span className="space-y-1">
                        <span className="block text-sm font-medium text-gray-900">Dark mode</span>
                        <span className="block text-sm text-gray-500">Documents stay on a white page, as they print.</span>
                    </span>
                    <input
                        type="checkbox"
                        checked={dark}
                        onChange={(e) => {
                            const next = e.target.checked;
                            setDraft(next);
                            document.documentElement.classList.toggle("dark", next);
                            try { localStorage.setItem("rose-theme", next ? "dark" : "light"); } catch { /* ignore */ }
                            void updateUserProfile({ darkMode: next });
                        }}
                        className="h-4 w-4 accent-gray-900"
                    />
                </label>
            </AccountSection>
        </section>
    );
}
