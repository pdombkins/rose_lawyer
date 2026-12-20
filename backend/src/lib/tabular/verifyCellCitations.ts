/**
 * F1 — quote checking for tabular review cells (completes M08).
 *
 * Cells carry inline citations `[[page:N||quote:…]]` (or the spreadsheet
 * form `[[sheet:…||cell:…||quote:…]]`) in `summary` and `reasoning`. Each
 * quote is looked for in the document text the cell was extracted from,
 * with M08's matcher:
 *   verified   — left as is;
 *   repaired   — the exact excerpt replaces the model's wording in the marker;
 *   unverified — left as written, and recorded so the UI can mark it.
 * The cell's flag is never changed (Peter, 21 Dec 2026): the flag is the
 * model's view of the content, the marker is Rose's view of the evidence.
 */

import { matchQuote, type QuoteVerification } from "../chat/verifyCitations";

export type CellCitationCheck = {
    field: "summary" | "reasoning";
    quote: string;
    status: QuoteVerification;
    original_quote?: string;
};

const MARKER_RE = /\[\[((?:[^\[\]]|\[[^\]]*\])+)\]\]/g;
const QUOTE_RE = /(\|\|(?:quote:)?)([\s\S]+)$/i;

function checkField(
    text: string,
    field: CellCitationCheck["field"],
    source: string,
    checks: CellCitationCheck[],
): string {
    return text.replace(MARKER_RE, (full, meta: string) => {
        if (!/^(page:\d+|sheet:)/i.test(meta)) return full;
        const m = meta.match(QUOTE_RE);
        if (!m) return full;
        const quote = m[2].trim();
        if (!quote) return full;
        const r = matchQuote(source, quote);
        if (r.status === "repaired" && r.excerpt) {
            // Keep the marker parseable: no brackets inside it.
            const excerpt = r.excerpt.replace(/[\[\]]/g, "").replace(/\s+/g, " ").trim();
            checks.push({ field, quote: excerpt, status: "repaired", original_quote: quote });
            return `[[${meta.slice(0, meta.length - m[0].length)}${m[1]}${excerpt}]]`;
        }
        checks.push({ field, quote, status: r.status });
        return full;
    });
}

/**
 * Check a cell result's citations against the document text. Returns a new
 * result with repaired quotes, `citation_checks`, and `citations_unverified`
 * when any quote was not found. An empty source (unreadable document) leaves
 * the result unchanged — "could not check" is not "not found".
 */
export function verifyCellCitations<T extends { summary?: unknown; reasoning?: unknown }>(
    result: T,
    source: string,
): T & { citation_checks?: CellCitationCheck[]; citations_unverified?: boolean } {
    if (!source || !source.trim()) return result;
    const checks: CellCitationCheck[] = [];
    const out: Record<string, unknown> = { ...result };
    if (typeof result.summary === "string") out.summary = checkField(result.summary, "summary", source, checks);
    if (typeof result.reasoning === "string") out.reasoning = checkField(result.reasoning, "reasoning", source, checks);
    if (!checks.length) return result;
    out.citation_checks = checks;
    if (checks.some((c) => c.status === "unverified")) out.citations_unverified = true;
    else delete out.citations_unverified;
    return out as T & { citation_checks?: CellCitationCheck[]; citations_unverified?: boolean };
}

/** F1 — a tabular-chat citation's quote checked against its cell's summary. */
export function verifyAgainstCell(quote: string, cellSummary: string | null | undefined): QuoteVerification | undefined {
    if (!cellSummary) return undefined;
    return matchQuote(cellSummary, quote).status;
}
