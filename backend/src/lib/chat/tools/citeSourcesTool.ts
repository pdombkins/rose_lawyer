/**
 * M07 — cite_sources (Mike OSS #931, #965, 1f39f630, adapted).
 *
 * The model records each [N] marker as it writes it, one quote per entry,
 * instead of appending a <CITATIONS> block at the end. Entries are checked
 * against the cited document straight away (M08), so the model learns about
 * a quote it got wrong while it can still fix it. Recording a ref again
 * replaces the earlier entry.
 *
 * Case law is deliberately NOT recorded here: it is checked by the existing
 * Jade/AustLII chain (verify_citation), which this tool does not touch.
 */

import type { OpenAIToolSchema } from "../../llm";
import type { DocIndex, DocStore } from "../types";
import type { createServerSupabase } from "../../supabase";
import { matchQuote, type DocTextCache, verifyDocumentCitations } from "../verifyCitations";

export const CITE_SOURCES_TOOL: OpenAIToolSchema = {
  type: "function",
  function: {
    name: "cite_sources",
    description:
      "Record the source for each [N] citation marker in your answer. One entry per marker, one verbatim quote per entry. Call it before or as you write the markers; you may call it more than once. Recording a ref again replaces it. Only for documents in this conversation (doc_id like \"doc-0\") — not for case law.",
    parameters: {
      type: "object",
      properties: {
        entries: {
          type: "array",
          items: {
            type: "object",
            properties: {
              ref: { type: "integer", description: "The N of the [N] marker." },
              doc_id: { type: "string", description: "Chat-local label, e.g. \"doc-0\"." },
              quote: { type: "string", description: "Exact verbatim text from the document, ideally 25 words or fewer." },
              page: { type: ["integer", "string"], description: "Sequential [Page N] marker, or \"N-M\" across a page break. Omit if none." },
              sheet: { type: "string", description: "Spreadsheet sources: sheet name." },
              cell: { type: "string", description: "Spreadsheet sources: A1 address or range." },
            },
            required: ["ref", "doc_id", "quote"],
          },
        },
      },
      required: ["entries"],
    },
  },
} as OpenAIToolSchema;

export type RecordedCitation = {
  kind: "document";
  ref: number;
  doc_id: string;
  page: number | string;
  quote: string;
  sheet?: string;
  cell?: string;
  quotes: { page: number | string; quote: string; sheet?: string; cell?: string }[];
};

export type CiteSourcesState = Map<number, RecordedCitation>;

function pageOf(v: unknown): number | string {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && /^\d+\s*-\s*\d+$/.test(v)) return v.replace(/\s/g, "");
  const n = parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) ? n : 1;
}

export async function runCiteSources(
  input: unknown,
  state: CiteSourcesState,
  ctx: { docStore: DocStore; docIndex: DocIndex; db: ReturnType<typeof createServerSupabase>; cache: DocTextCache },
): Promise<string> {
  const entries = Array.isArray((input as { entries?: unknown })?.entries)
    ? ((input as { entries: unknown[] }).entries)
    : [];
  const recorded: { ref: number; verification: string; source_excerpt?: string }[] = [];
  const rejected: { ref: unknown; reason: string }[] = [];
  const seen = new Set<number>();
  for (const raw of entries) {
    const e = (raw ?? {}) as Record<string, unknown>;
    const ref = typeof e.ref === "number" ? e.ref : parseInt(String(e.ref ?? ""), 10);
    if (!Number.isInteger(ref) || ref < 1) { rejected.push({ ref: e.ref, reason: "ref must be a positive integer" }); continue; }
    if (seen.has(ref)) { rejected.push({ ref, reason: "ref used twice in this call — one quote per citation; use side-by-side markers like [3][4] for several quotes" }); continue; }
    seen.add(ref);
    if ("case" in e || "mnc" in e || "citation" in e) {
      rejected.push({ ref, reason: "cite_sources is for documents only. Check case law with verify_citation and cite it in AGLC4 form in prose, without an [N] marker." });
      continue;
    }
    const docId = typeof e.doc_id === "string" ? e.doc_id.trim() : "";
    if (!docId || !ctx.docStore.has(docId)) {
      rejected.push({ ref, reason: `unknown doc_id "${docId}" — use a chat-local label such as ${Object.keys(ctx.docIndex).slice(0, 3).map((k) => `"${k}"`).join(", ") || "\"doc-0\""}` });
      continue;
    }
    const quote = typeof e.quote === "string" ? e.quote.trim() : "";
    if (!quote) { rejected.push({ ref, reason: "quote is empty" }); continue; }
    const loc = {
      page: pageOf(e.page),
      ...(typeof e.sheet === "string" && e.sheet.trim() ? { sheet: e.sheet.trim() } : {}),
      ...(typeof e.cell === "string" && e.cell.trim() ? { cell: e.cell.trim() } : {}),
    };
    const c: RecordedCitation = { kind: "document", ref, doc_id: docId, quote, ...loc, quotes: [{ ...loc, quote }] };
    await verifyDocumentCitations([c], { ...ctx });
    const v = (c.quotes[0] as { verification?: string }).verification ?? "not_checked";
    state.set(ref, c);
    recorded.push({ ref, verification: v, ...(v === "repaired" ? { source_excerpt: c.quotes[0].quote } : {}) });
  }
  const unverified = recorded.filter((r) => r.verification === "unverified").map((r) => r.ref);
  return JSON.stringify({
    recorded,
    rejected,
    ...(unverified.length
      ? { note: `Quotes for ${unverified.map((r) => `[${r}]`).join(", ")} were not found in the document. Re-read the passage and record those refs again with the exact text, or drop the claim.` }
      : {}),
  });
}

/** [N] markers in visible text, excluding the <CITATIONS> block. */
export function markerRefs(text: string): number[] {
  const visible = text.replace(/<CITATIONS>[\s\S]*?(<\/CITATIONS>|$)/g, "");
  const refs = new Set<number>();
  for (const m of visible.matchAll(/\[(\d{1,3})\](?!\()/g)) refs.add(Number(m[1]));
  return [...refs].sort((a, b) => a - b);
}

export { matchQuote };
