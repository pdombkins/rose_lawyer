/**
 * Jev (TypeSafe) — structured-judgment client.
 *
 * WHY THIS IS NOT IN lib/llm/
 * ---------------------------
 * Jev is not a chat model and must not be treated as one. It takes a `state`
 * (the thing being judged) plus one or more typed `questions`, and returns
 * TYPED answers with calibrated probabilities — a category, a score on an
 * ordered scale, or a yes/no probability. There are no messages, no system
 * prompt, no streaming, no tools, and deliberately NO generated rationale.
 *
 * So it deliberately does NOT join the `Provider` union or MODEL_REGISTRY.
 * MODEL_REGISTRY feeds the model picker students choose from for chat and
 * the admin `student_allowed_models` allow-list; adding Jev there would let
 * someone select it as their chat model and get a broken conversation.
 * Pricing instead rides on `EXTRA_PRICES` in pricing.ts, which already
 * carries the other non-chat capability (gemini-embedding-001).
 *
 * The absence of a rationale is a feature, not a gap: a Jev column answers
 * "what is the judgment, and how confident is the model" without the
 * post-hoc narrative an LLM would produce. Rose surfaces that plainly in
 * the cell — see `reasoning` in buildOutcome() — because a confident number
 * you cannot interrogate is exactly the thing a lawyer has to decide
 * whether to put their name to.
 *
 * Docs: https://docs.typesafe.ai  ·  API: POST https://api.typesafe.ai/v1/systemone
 */

const JEV_ENDPOINT = "https://api.typesafe.ai/v1/systemone";

/** Model id recorded against spend. Also keyed in pricing.ts EXTRA_PRICES. */
export const JEV_MODEL_ID = "jev-latest";

/**
 * `state` is capped at roughly 32k tokens by the API (64k total request
 * budget, shared with the questions). 4 chars/token is the same rough
 * conversion the tabular spend estimator uses, so ~100k chars leaves real
 * headroom for the question block without a round-trip to count tokens.
 */
const MAX_STATE_CHARS = 100_000;

// ---------------------------------------------------------------------------
// Column configuration (persisted inside tabular_reviews.columns_config)
// ---------------------------------------------------------------------------

export type JevJudgmentKind = "choice" | "score" | "noul";

/** One option (choice) or one ordered level (score). Unused for noul. */
export type JevCriterion = {
    label: string;
    description?: string;
};

export type JevColumnConfig = {
    kind: JevJudgmentKind;
    /** What the model is being asked to judge. Kept short and neutral. */
    instructions: string;
    /** choice: the options. score: the ordered levels, lowest first. */
    criteria?: JevCriterion[];
};

// ---------------------------------------------------------------------------
// Wire types
// ---------------------------------------------------------------------------

type JevQuestion =
    | { type: "choice"; instructions: string; criteria: Record<string, string> }
    | { type: "score"; instructions: string; criteria: string[] }
    | { type: "noul"; instructions: string };

type JevAnswer = {
    type?: string;
    choice?: string;
    score?: number;
    noul?: number;
    confidence?: number;
    legend?: Record<string, string>;
    probabilities?: Record<string, number>;
};

type JevResponse = {
    model?: string;
    answers?: Record<string, JevAnswer>;
    usage?: { input_tokens?: number; output_tokens?: number };
    error?: { message?: string } | string | null;
};

export type JevUsage = { inputTokens: number; outputTokens: number };

/** What a Jev column contributes to a tabular cell. */
export type JevCellOutcome = {
    summary: string;
    flag: "green" | "grey" | "yellow" | "red";
    reasoning: string;
    value: unknown;
    severity?: "low" | "medium" | "high";
    jev: {
        kind: JevJudgmentKind;
        model: string;
        confidence?: number;
        probabilities?: Record<string, number>;
        legend?: Record<string, string>;
        truncated: boolean;
    };
    usage: JevUsage;
};

// ---------------------------------------------------------------------------
// Configuration helpers
// ---------------------------------------------------------------------------

/**
 * Strip a matching pair of surrounding quotes or angle brackets.
 *
 * Setting a secret from a shell or a dashboard field very easily stores
 * `"sk-..."` rather than `sk-...`, and the resulting 401 looks identical to
 * a genuinely bad key. Angle brackets are the same error one step earlier:
 * documentation writes the placeholder as `<your key>`, and the brackets
 * come along with the paste. Both happened here during setup. None of these
 * characters are valid in a bearer token, so removing them can only help.
 */
function unwrapSecret(value: string): string {
    const v = value.trim();
    if (v.length >= 2 && /^(".*"|'.*'|<.*>)$/s.test(v)) {
        return v.slice(1, -1).trim();
    }
    return v;
}

function typesafeApiKey(override?: string | null): string {
    const key =
        unwrapSecret(override ?? "") ||
        unwrapSecret(process.env.TYPESAFE_API_KEY ?? "");
    if (!key) {
        throw new Error(
            "Jev is not configured. Set TYPESAFE_API_KEY on the backend, or add a personal Jev key under Account → API keys.",
        );
    }
    return key;
}

/** Is Jev usable at all right now? Drives the UI's availability hint. */
export function jevConfigured(override?: string | null): boolean {
    return !!(override?.trim() || process.env.TYPESAFE_API_KEY?.trim());
}

/**
 * Validate a column's Jev config. Returns a human-readable problem, or null
 * when the config is usable. Called both at save time (so a bad rubric is
 * rejected in the modal) and at generate time (so a rubric edited directly
 * in a seed script still can't reach the API malformed).
 */
export function validateJevConfig(cfg: JevColumnConfig | undefined | null): string | null {
    if (!cfg) return "This column is missing its Jev judgment settings.";
    if (!cfg.instructions?.trim()) {
        return "Tell Jev what to judge — the instructions cannot be empty.";
    }
    if (cfg.kind === "noul") return null;

    const criteria = (cfg.criteria ?? []).filter((c) => c.label?.trim());
    if (cfg.kind === "choice") {
        if (criteria.length < 2) return "A choice needs at least two options.";
        if (criteria.length > 255) return "A choice allows at most 255 options.";
        const seen = new Set<string>();
        for (const c of criteria) {
            const key = c.label.trim().toLowerCase();
            if (seen.has(key)) return `Duplicate option "${c.label.trim()}".`;
            seen.add(key);
        }
        return null;
    }
    // score
    if (criteria.length < 2) return "A score needs at least two levels.";
    if (criteria.length > 10) return "A score allows at most ten levels.";
    return null;
}

function toWireQuestion(cfg: JevColumnConfig): JevQuestion {
    const instructions = cfg.instructions.trim();
    const criteria = (cfg.criteria ?? []).filter((c) => c.label?.trim());

    if (cfg.kind === "noul") return { type: "noul", instructions };

    if (cfg.kind === "choice") {
        const map: Record<string, string> = {};
        for (const c of criteria) {
            map[c.label.trim()] = c.description?.trim() || c.label.trim();
        }
        return { type: "choice", instructions, criteria: map };
    }

    return {
        type: "score",
        instructions,
        // Ordered lowest-first; the description carries the calibration, so
        // fall back to the label when the author didn't write one.
        criteria: criteria.map((c) => c.description?.trim() || c.label.trim()),
    };
}

// ---------------------------------------------------------------------------
// Transport
// ---------------------------------------------------------------------------

const RETRYABLE = new Set([429, 529]);
const MAX_ATTEMPTS = 4;

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callJev(
    state: Record<string, string>,
    question: JevQuestion,
    apiKey: string,
): Promise<JevResponse> {
    const body = JSON.stringify({
        state,
        model: JEV_MODEL_ID,
        questions: { judgment: question },
    });

    let lastError = "";
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
        let res: Response;
        try {
            res = await fetch(JEV_ENDPOINT, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    "Content-Type": "application/json",
                },
                body,
            });
        } catch (err) {
            // Network-level failure: retry, it may be transient.
            lastError = err instanceof Error ? err.message : String(err);
            if (attempt === MAX_ATTEMPTS) break;
            await sleep(400 * 2 ** (attempt - 1));
            continue;
        }

        if (res.ok) return (await res.json()) as JevResponse;

        const text = await res.text().catch(() => "");
        if (res.status === 401) {
            throw new Error(
                "Jev rejected the API key (401). Check TYPESAFE_API_KEY on the backend.",
            );
        }
        if (res.status === 422) {
            // Validation failure is deterministic — retrying cannot help.
            throw new Error(`Jev rejected the request (422): ${text.slice(0, 300)}`);
        }
        lastError = `HTTP ${res.status}${text ? `: ${text.slice(0, 300)}` : ""}`;
        if (!RETRYABLE.has(res.status) || attempt === MAX_ATTEMPTS) break;
        await sleep(400 * 2 ** (attempt - 1));
    }
    throw new Error(`Jev request failed — ${lastError}`);
}

// ---------------------------------------------------------------------------
// Answer → cell
// ---------------------------------------------------------------------------

/** One decimal place, without a trailing ".0" on a whole number. */
function round1(n: number): string {
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

/**
 * The level the model actually considered most likely. Preferred over the
 * expected-value score for labelling, since the score can sit between two
 * levels and belong to neither. Falls back to rounding the score when no
 * distribution came back.
 */
function topLevelIndex(
    probabilities: Record<string, number> | undefined,
    score: number | null,
): number | null {
    if (probabilities) {
        let bestKey: number | null = null;
        let bestP = -1;
        for (const [k, p] of Object.entries(probabilities)) {
            const idx = Number(k);
            if (!Number.isInteger(idx) || typeof p !== "number") continue;
            if (p > bestP) {
                bestP = p;
                bestKey = idx;
            }
        }
        if (bestKey !== null) return bestKey;
    }
    return score === null ? null : Math.round(score);
}

function pct(n: number | undefined): string {
    if (typeof n !== "number" || Number.isNaN(n)) return "—";
    return `${Math.round(n * 100)}%`;
}

/** Distribution rendered as a readable line, strongest first. */
function describeDistribution(
    probabilities: Record<string, number> | undefined,
    legend?: Record<string, string>,
): string {
    if (!probabilities) return "";
    const rows = Object.entries(probabilities)
        .filter(([, p]) => typeof p === "number")
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([k, p]) => `${legend?.[k]?.trim() || k} ${pct(p)}`);
    return rows.join(" · ");
}

function buildOutcome(
    cfg: JevColumnConfig,
    answer: JevAnswer,
    model: string,
    usage: JevUsage,
    truncated: boolean,
): JevCellOutcome {
    const distribution = describeDistribution(answer.probabilities, answer.legend);
    // Jev returns no rationale by design. Say so in the cell rather than
    // leaving `reasoning` blank, so nobody reads the silence as an omission
    // or a failure — and so the contrast with an LLM column is explicit.
    const noRationale =
        "Jev returns a typed judgment with a calibrated probability, not an explanation — there is no reasoning to show. Interrogate the rubric and the distribution, not a narrative.";

    let summary: string;
    let flag: JevCellOutcome["flag"] = "grey";
    let value: unknown;
    let severity: JevCellOutcome["severity"];

    if (cfg.kind === "choice") {
        const chosen = answer.choice ?? "";
        value = chosen || null;
        summary = chosen || "No answer";
        // A category carries no inherent risk direction, so it stays neutral.
        flag = chosen ? "grey" : "yellow";
    } else if (cfg.kind === "score") {
        const levels = (cfg.criteria ?? []).filter((c) => c.label?.trim());
        // `score` is a CALIBRATED EXPECTED VALUE across the distribution, not
        // an index — a two-level split of 35/65 returns 2.64, not 2 or 3. So
        // it must not be used to index `levels`; the readable label is the
        // most probable level, and the fractional score is kept beside it
        // because the distance from a whole number is itself information.
        const score = typeof answer.score === "number" ? answer.score : null;
        const top = topLevelIndex(answer.probabilities, score);
        const label =
            top !== null && levels[top]?.label ? levels[top].label.trim() : null;
        value = score;
        const max = levels.length - 1;
        summary =
            score === null
                ? "No answer"
                : label
                  ? `${label} (${round1(score)} of ${max})`
                  : `Level ${round1(score)} of ${max}`;
        if (score !== null && levels.length > 1) {
            // Presentation heuristic only: an ordered scale reads low→high as
            // benign→serious, matching how `risk` columns already colour.
            const ratio = score / max;
            flag = ratio >= 0.67 ? "red" : ratio >= 0.34 ? "yellow" : "green";
            severity = ratio >= 0.67 ? "high" : ratio >= 0.34 ? "medium" : "low";
        }
    } else {
        const p = typeof answer.noul === "number" ? answer.noul : null;
        value = p;
        summary = p === null ? "No answer" : p >= 0.5 ? `Yes (${pct(p)})` : `No (${pct(1 - p)})`;
        flag = p === null ? "yellow" : p >= 0.5 ? "yellow" : "green";
    }

    const confidenceLine =
        typeof answer.confidence === "number"
            ? `Confidence ${pct(answer.confidence)}.`
            : cfg.kind === "noul" && typeof answer.noul === "number"
              ? `Probability ${pct(answer.noul)}.`
              : "";

    const truncationLine = truncated
        ? " The document was truncated to fit Jev's input budget, so this judgment is based on the opening portion only."
        : "";

    const reasoning = [
        confidenceLine,
        distribution ? `Distribution: ${distribution}.` : "",
        noRationale,
    ]
        .filter(Boolean)
        .join(" ") + truncationLine;

    return {
        summary,
        flag,
        reasoning,
        value,
        ...(severity ? { severity } : {}),
        jev: {
            kind: cfg.kind,
            model,
            confidence: answer.confidence,
            probabilities: answer.probabilities,
            legend: answer.legend,
            truncated,
        },
        usage,
    };
}

// ---------------------------------------------------------------------------
// Public entry point
// ---------------------------------------------------------------------------

/**
 * Judge one document against one column's rubric.
 *
 * One call per (document, column): the API evaluates a single `state` per
 * request, so there is no batching across documents. Columns could in
 * principle be batched into one call per document (the API takes many
 * questions at once and charges only the extra question tokens), but Rose
 * keeps them separate so one malformed rubric can't fail a whole row.
 */
export async function runJevJudgment(params: {
    config: JevColumnConfig;
    documentName: string;
    documentText: string;
    /** Optional fixed reference document (C031), folded into the state. */
    reference?: { name: string; text: string } | null;
    apiKeyOverride?: string | null;
}): Promise<JevCellOutcome> {
    const problem = validateJevConfig(params.config);
    if (problem) throw new Error(problem);

    const apiKey = typesafeApiKey(params.apiKeyOverride);

    const raw = params.documentText ?? "";
    const truncated = raw.length > MAX_STATE_CHARS;
    const documentText = truncated ? raw.slice(0, MAX_STATE_CHARS) : raw;

    // The API takes a string, a JSON object or a JSON array as `state`. An
    // object is used deliberately: it keeps the document, its name and any
    // reference document as distinct labelled fields, so the model is not
    // inferring where one ends and the next begins from punctuation.
    const state: Record<string, string> = {
        document_name: params.documentName,
        document: documentText,
        ...(params.reference
            ? {
                  reference_name: params.reference.name,
                  reference_document: params.reference.text.slice(0, 20_000),
              }
            : {}),
    };

    const response = await callJev(state, toWireQuestion(params.config), apiKey);
    const answer = response.answers?.judgment;
    if (!answer) {
        throw new Error("Jev returned no answer for this column.");
    }

    return buildOutcome(
        params.config,
        answer,
        response.model || JEV_MODEL_ID,
        {
            inputTokens: response.usage?.input_tokens ?? 0,
            outputTokens: response.usage?.output_tokens ?? 0,
        },
        truncated,
    );
}
