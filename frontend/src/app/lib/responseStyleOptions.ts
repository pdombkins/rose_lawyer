/** M14/F4 — response language and style choices (mirrors backend lib/responseStyle.ts). */

export const RESPONSE_LANGUAGES: [string, string][] = [
    ["en-AU", "English (Australia)"], ["en-GB", "English (UK)"], ["en-US", "English (US)"], ["en-NZ", "English (New Zealand)"],
    ["mi", "te reo Māori"], ["fr", "French"], ["de", "German"], ["es", "Spanish"], ["it", "Italian"], ["pt", "Portuguese"],
    ["nl", "Dutch"], ["zh-Hans", "Chinese (Simplified)"], ["zh-Hant", "Chinese (Traditional)"], ["ja", "Japanese"],
    ["ko", "Korean"], ["vi", "Vietnamese"], ["id", "Indonesian"], ["hi", "Hindi"], ["ar", "Arabic"],
];

export const RESPONSE_STYLE_FIELDS: { key: string; label: string; options: [string, string][] }[] = [
    { key: "verbosity", label: "Length", options: [["concise", "Concise"], ["detailed", "Detailed"]] },
    { key: "headers", label: "Headings", options: [["avoid", "Avoid"], ["use", "Use"]] },
    { key: "lists", label: "Lists", options: [["avoid", "Prefer prose"], ["use", "Use lists"]] },
    { key: "tone", label: "Tone", options: [["formal", "Formal"], ["plain", "Plain English"], ["conversational", "Conversational"]] },
];

export const languageLabel = (code?: string | null) =>
    RESPONSE_LANGUAGES.find(([c]) => c === code)?.[1] ?? "English (Australia)";

export const styleLabel = (key: string, value?: string | null) =>
    RESPONSE_STYLE_FIELDS.find((f) => f.key === key)?.options.find(([v]) => v === value)?.[1] ?? null;

export type ResponseDefaults = { language?: string | null; style?: Record<string, string> | null };
