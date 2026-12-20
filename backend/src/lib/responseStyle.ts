import type { createServerSupabase } from "./supabase";
import { getAppSetting } from "./appSettings";
import { listUserGroupIds } from "./groupAccess";

/**
 * M14 — response style and language (Mike OSS 663d3b16, 190f0a2f, 48df0f40).
 * Sparse settings on user_profiles; each chosen value becomes one line of the
 * system prompt, placed after organisation/project context and before the
 * user's own free-text context. Default language: English (Australia).
 */

export const RESPONSE_LANGUAGES: Record<string, string> = {
    "en-AU": "English (Australia)",
    "en-GB": "English (UK)",
    "en-US": "English (US)",
    "en-NZ": "English (New Zealand)",
    mi: "te reo Māori",
    fr: "French",
    de: "German",
    es: "Spanish",
    it: "Italian",
    pt: "Portuguese",
    nl: "Dutch",
    "zh-Hans": "Chinese (Simplified)",
    "zh-Hant": "Chinese (Traditional)",
    ja: "Japanese",
    ko: "Korean",
    vi: "Vietnamese",
    id: "Indonesian",
    hi: "Hindi",
    ar: "Arabic",
};
export const DEFAULT_RESPONSE_LANGUAGE = "en-AU";

export const RESPONSE_STYLE_OPTIONS = {
    verbosity: { concise: "Keep answers concise: lead with the answer and omit background unless asked.", detailed: "Give detailed answers that explain reasoning and relevant background." },
    headers: { avoid: "Avoid section headings unless the answer is long.", use: "Organise longer answers under clear headings." },
    lists: { avoid: "Prefer prose to bullet points.", use: "Use bullet or numbered lists where they aid scanning." },
    tone: { formal: "Use a formal, professional tone.", plain: "Use plain English and avoid jargon where possible.", conversational: "Use a friendly, conversational tone." },
} as const;
export type ResponseStyle = { [K in keyof typeof RESPONSE_STYLE_OPTIONS]?: keyof (typeof RESPONSE_STYLE_OPTIONS)[K] };

export function sanitiseResponseStyle(raw: unknown): ResponseStyle | null {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
        const opts = (RESPONSE_STYLE_OPTIONS as Record<string, Record<string, string>>)[k];
        if (!opts) return null;
        if (v === null || v === "" || v === undefined) continue;
        if (typeof v !== "string" || !(v in opts)) return null;
        out[k] = v;
    }
    return out as ResponseStyle;
}

export function responseStyleLines(style: unknown, language: string | null | undefined): string {
    const lines: string[] = [];
    const lang = language && RESPONSE_LANGUAGES[language] ? language : DEFAULT_RESPONSE_LANGUAGE;
    lines.push(
        lang.startsWith("en-")
            ? `Write in ${RESPONSE_LANGUAGES[lang]} spelling and usage.`
            : `Write your answers in ${RESPONSE_LANGUAGES[lang]}. Keep quotations from documents in their original language.`,
    );
    const s = sanitiseResponseStyle(style) ?? {};
    for (const [k, v] of Object.entries(s)) {
        const line = (RESPONSE_STYLE_OPTIONS as Record<string, Record<string, string>>)[k]?.[v as string];
        if (line) lines.push(line);
    }
    return lines.join("\n");
}

// ---------------------------------------------------------------------------
// F4 — class (group) and organisation defaults
// ---------------------------------------------------------------------------


type Db = ReturnType<typeof createServerSupabase>;

export type ResponseDefaults = { language?: string | null; style?: ResponseStyle | null };
export const ORG_RESPONSE_DEFAULTS_KEY = "response_defaults";

export function sanitiseResponseDefaults(raw: unknown): ResponseDefaults | null {
    if (raw === null || raw === undefined) return {};
    if (typeof raw !== "object" || Array.isArray(raw)) return null;
    const r = raw as Record<string, unknown>;
    const out: ResponseDefaults = {};
    if (r.language !== undefined && r.language !== null && r.language !== "") {
        if (typeof r.language !== "string" || !(r.language in RESPONSE_LANGUAGES)) return null;
        out.language = r.language;
    }
    if (r.style !== undefined && r.style !== null) {
        const style = sanitiseResponseStyle(r.style);
        if (!style) return null;
        if (Object.keys(style).length) out.style = style;
    }
    return out;
}

export type ResolvedResponseSettings = {
    language: string;
    style: ResponseStyle;
    /** The class default that applies to this user, if any. */
    classDefault: (ResponseDefaults & { locked: boolean; groupName: string; conflicting: boolean }) | null;
    orgDefault: ResponseDefaults | null;
    locked: boolean;
};

/**
 * Precedence (Peter, 21 Dec 2026): a locked group default; otherwise the
 * user's own choice, then their group's default, then the organisation
 * default, then English (Australia). Style is resolved key by key.
 */
export async function resolveResponseSettings(
    db: Db,
    userId: string,
    profile?: { response_style?: unknown; response_language?: string | null; email?: string | null } | null,
): Promise<ResolvedResponseSettings> {
    let p = profile;
    if (!p) {
        const { data } = await db
            .from("user_profiles")
            .select("response_style, response_language, email")
            .eq("user_id", userId)
            .maybeSingle();
        p = (data as typeof profile) ?? null;
    }
    const groupIds = await listUserGroupIds(userId, p?.email ?? null, db).catch(() => [] as string[]);
    const [groupsRes, org] = await Promise.all([
        groupIds.length
            ? db
                  .from("user_groups")
                  .select("name, response_defaults, response_locked, response_defaults_updated_at")
                  .in("id", groupIds)
                  .not("response_defaults", "is", null)
                  .order("response_defaults_updated_at", { ascending: false, nullsFirst: false })
            : Promise.resolve({ data: [] }),
        getAppSetting<ResponseDefaults | null>(ORG_RESPONSE_DEFAULTS_KEY, null, db).catch(() => null),
    ]);
    const groups = ((groupsRes.data ?? []) as {
        name: string;
        response_defaults: ResponseDefaults | null;
        response_locked: boolean;
    }[]).filter((g) => g.response_defaults && (g.response_defaults.language || g.response_defaults.style));
    const top = groups.find((g) => g.response_locked) ?? groups[0] ?? null;
    const conflicting =
        new Set(groups.map((g) => JSON.stringify(g.response_defaults))).size > 1;
    const classDefault = top
        ? {
              ...(sanitiseResponseDefaults(top.response_defaults) ?? {}),
              locked: !!top.response_locked,
              groupName: top.name,
              conflicting,
          }
        : null;
    const orgDefault = sanitiseResponseDefaults(org) ?? null;
    const own = { language: p?.response_language ?? null, style: sanitiseResponseStyle(p?.response_style) ?? {} };

    if (classDefault?.locked) {
        return {
            language: classDefault.language ?? orgDefault?.language ?? DEFAULT_RESPONSE_LANGUAGE,
            style: { ...(orgDefault?.style ?? {}), ...(classDefault.style ?? {}) },
            classDefault,
            orgDefault,
            locked: true,
        };
    }
    return {
        language: own.language ?? classDefault?.language ?? orgDefault?.language ?? DEFAULT_RESPONSE_LANGUAGE,
        style: { ...(orgDefault?.style ?? {}), ...(classDefault?.style ?? {}), ...own.style },
        classDefault,
        orgDefault,
        locked: false,
    };
}
