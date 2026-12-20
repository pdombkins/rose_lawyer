/**
 * M08 — server-side verification of document quotes (Mike OSS a05e2956,
 * 2fc7a6da, adapted).
 *
 * Each document quote is looked for in the text Rose extracted from the
 * cited document, in three passes:
 *   1. exact;
 *   2. tolerant of case and whitespace;
 *   3. tolerant of punctuation as well (curly quotes, dashes, table pipes).
 * A pass-1 hit is "verified". A hit only in pass 2 or 3 is "repaired": the
 * exact source excerpt replaces the model's near-miss and the model's text
 * is kept as original_quote. No hit is "unverified" — the quote stays as
 * written and the UI marks it "Not found in source".
 *
 * Case citations are not checked here; Deep-verify (C024) keeps the
 * Jade/AustLII path for those.
 */

import type { createServerSupabase } from "../supabase";
import type { DocIndex, DocStore } from "./types";
import { readDocumentContent } from "./tools/documentOps";

export type QuoteVerification = "verified" | "repaired" | "unverified";

type Db = ReturnType<typeof createServerSupabase>;

/** Text-per-label cache for one assistant turn. */
export type DocTextCache = Map<string, Promise<string | null>>;

const PAGE_BREAK = "[[PAGE_BREAK]]";

function cleanQuote(q: string): string {
  return q.split(PAGE_BREAK).join(" ").replace(/\[Page \d+\]/g, " ").trim();
}

function normalise(
  text: string,
  dropPunct: boolean,
): { norm: string; map: number[] } {
  const out: string[] = [];
  const map: number[] = [];
  let prevSpace = true;
  for (let i = 0; i < text.length; i++) {
    let ch = text[i];
    if (dropPunct && !/[\p{L}\p{N}\s]/u.test(ch)) ch = " ";
    if (/\s/.test(ch)) {
      if (!prevSpace) {
        out.push(" ");
        map.push(i);
        prevSpace = true;
      }
      continue;
    }
    out.push(ch.toLowerCase());
    map.push(i);
    prevSpace = false;
  }
  while (out.length && out[out.length - 1] === " ") {
    out.pop();
    map.pop();
  }
  return { norm: out.join(""), map };
}

/** Locate `quote` in `source`. Returns the verdict and the exact excerpt. */
export function matchQuote(
  source: string,
  quote: string,
): { status: QuoteVerification; excerpt?: string } {
  const q = cleanQuote(quote);
  if (!q) return { status: "unverified" };
  if (source.includes(q)) return { status: "verified", excerpt: q };
  for (const dropPunct of [false, true]) {
    const s = normalise(source, dropPunct);
    const n = normalise(q, dropPunct).norm;
    if (n.length < 4) continue;
    const at = s.norm.indexOf(n);
    if (at >= 0) {
      const start = s.map[at];
      const end = s.map[at + n.length - 1] + 1;
      return { status: "repaired", excerpt: source.slice(start, end).trim() };
    }
  }
  return { status: "unverified" };
}

async function docText(
  label: string,
  ctx: { docStore: DocStore; docIndex: DocIndex; db: Db; cache: DocTextCache },
): Promise<string | null> {
  let p = ctx.cache.get(label);
  if (!p) {
    p = readDocumentContent(label, ctx.docStore, () => {}, ctx.docIndex, ctx.db, {
      emitEvents: false,
    })
      .then((t) => (t && t !== "Document not found." ? t : null))
      .catch(() => null);
    ctx.cache.set(label, p);
  }
  return p;
}

type QuoteLike = { quote: string; original_quote?: string; verification?: QuoteVerification };
type CitationLike = {
  kind?: string;
  doc_id?: string;
  quote?: string;
  quotes?: QuoteLike[];
  verification?: QuoteVerification;
};

/**
 * Verify every document citation in place. Citations whose document text
 * can't be read are left without a verdict (not marked unverified — we
 * could not check, which is different from "not there").
 */
export async function verifyDocumentCitations<T extends CitationLike>(
  citations: T[],
  ctx: { docStore: DocStore; docIndex: DocIndex; db: Db; cache?: DocTextCache },
): Promise<T[]> {
  const cache = ctx.cache ?? new Map();
  for (const c of citations) {
    if (c.kind === "case" || !c.doc_id) continue;
    const text = await docText(c.doc_id, { ...ctx, cache });
    if (!text) continue;
    const quotes = c.quotes?.length ? c.quotes : c.quote ? [{ quote: c.quote }] : [];
    const verdicts: QuoteVerification[] = [];
    for (const q of quotes) {
      const r = matchQuote(text, q.quote);
      q.verification = r.status;
      if (r.status === "repaired" && r.excerpt) {
        q.original_quote = q.quote;
        q.quote = r.excerpt;
      }
      verdicts.push(r.status);
    }
    if (c.quotes?.length && c.quote !== undefined) c.quote = c.quotes[0].quote;
    c.verification = verdicts.includes("unverified")
      ? "unverified"
      : verdicts.includes("repaired")
        ? "repaired"
        : verdicts.length
          ? "verified"
          : undefined;
  }
  return citations;
}
