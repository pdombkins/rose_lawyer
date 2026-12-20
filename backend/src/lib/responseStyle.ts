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
