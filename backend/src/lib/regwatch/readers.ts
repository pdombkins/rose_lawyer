/**
 * Readers for each regulatory source kind (see sources.ts). Each turns one
 * fetched document into FeedItems; fetchSource() wraps fetching, parsing and
 * error capture so the scanner can record every source's outcome.
 */

import type { RegSource } from "./sources";

export type FeedItem = { title: string; url: string; summary: string; published: string | null };

export type SourceResult = { items: FeedItem[]; error: string | null };

// The label the scanner used while the ACCC feed was being read successfully
// (until Dec 2026). 21 Dec 2026: a "Mozilla/5.0 (compatible; …)" label drew
// 403s from OAIC and the ACCC, so this is restored. If a regulator still
// refuses, Rose respects that — it does not disguise itself as a browser.
const USER_AGENT = "Rose-Australia-regwatch/1.0 (research & educational; RSS reader)";
const MAX_ITEMS = 40;

export function decodeEntities(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, " ")
    .replace(/&rsquo;|&lsquo;/g, "'")
    .replace(/&rdquo;|&ldquo;/g, '"')
    .replace(/&ndash;/g, "–")
    .replace(/&mdash;/g, "—")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function text(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

/** "21 Dec 2026", "10 December 2026", RFC 822 or ISO → ISO, else null. */
export function toIsoDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const d = new Date(raw.trim());
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function absolute(href: string, base: string): string {
  try {
    return new URL(decodeEntities(href), base).toString();
  } catch {
    return "";
  }
}

/** RSS 2.0 / Atom. */
export function parseRss(xml: string): FeedItem[] {
  const items: FeedItem[] = [];
  const blocks =
    xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ??
    xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) ??
    [];
  for (const block of blocks.slice(0, MAX_ITEMS)) {
    const pick = (tag: string) => {
      const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
      return m ? text(m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")) : "";
    };
    const title = pick("title");
    let url = pick("link");
    if (!url) {
      const href = block.match(/<link[^>]*href="([^"]+)"/i);
      url = href ? decodeEntities(href[1]) : "";
    }
    const summary = (pick("description") || pick("summary")).slice(0, 600);
    const published = toIsoDate(pick("pubDate") || pick("updated") || pick("published"));
    if (title && url) items.push({ title, url, summary, published });
  }
  return items;
}

/** ASIC newsroom JSON: [{ name, url, publishedDate, metaDescription }]. */
export function parseAsicJson(json: unknown): FeedItem[] {
  if (!Array.isArray(json)) throw new Error("ASIC list is not an array");
  return json.slice(0, MAX_ITEMS).flatMap((r) => {
    const row = r as { name?: unknown; url?: unknown; publishedDate?: unknown; metaDescription?: unknown };
    const title = typeof row.name === "string" ? row.name.trim() : "";
    const url = typeof row.url === "string" ? absolute(row.url, "https://www.asic.gov.au") : "";
    if (!title || !url) return [];
    return [{
      title,
      url,
      summary: typeof row.metaDescription === "string" ? row.metaDescription.slice(0, 600) : "",
      published: toIsoDate(typeof row.publishedDate === "string" ? row.publishedDate : null),
    }];
  });
}

/** OAIC media centre cards: a.card-title, p.card-text, p.date. */
export function parseOaicPage(html: string): FeedItem[] {
  const items: FeedItem[] = [];
  for (const block of html.split(/class="card-content"/).slice(1, MAX_ITEMS + 1)) {
    const a = block.match(/<a\b([^>]*)class="card-title"([^>]*)>([\s\S]*?)<\/a>/);
    if (!a) continue;
    const href = (a[1] + a[2]).match(/href="([^"]+)"/);
    const title = text(a[3]);
    const url = href ? absolute(href[1], "https://www.oaic.gov.au") : "";
    const summary = text(block.match(/<p class="card-text">([\s\S]*?)<\/p>/)?.[1] ?? "").slice(0, 600);
    const published = toIsoDate(block.match(/<p class="date">([^<]+)<\/p>/)?.[1]);
    if (title && url) items.push({ title, url, summary, published });
  }
  return items;
}

/** Fair Work media releases: div.views-row > h2 > a, p.date-line, summary p. */
export function parseFwoPage(html: string): FeedItem[] {
  const items: FeedItem[] = [];
  for (const block of html.split(/class="views-row"/).slice(1, MAX_ITEMS + 1)) {
    const a = block.match(/<h2[^>]*>\s*<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    if (!a) continue;
    const title = text(a[2]);
    const url = absolute(a[1], "https://www.fairwork.gov.au");
    const dateLine = text(block.match(/class="date-line"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? "");
    const published = toIsoDate(dateLine.split("|").pop());
    const afterDate = block.split(/class="date-line"/)[1] ?? "";
    const summary = text(afterDate.match(/<div>\s*<p>([\s\S]*?)<\/p>/)?.[1] ?? "").slice(0, 600);
    if (title && url) items.push({ title, url, summary, published });
  }
  return items;
}

/** Federal Register API: Acts registered as made in the last 30 days. */
export function frlQueryUrl(base: string, now = new Date()): string {
  const since = new Date(now.getTime() - 30 * 86_400_000).toISOString().slice(0, 19);
  const q = new URLSearchParams({
    $filter: `collection eq 'Act' and asMadeRegisteredAt gt ${since}`,
    $orderby: "asMadeRegisteredAt desc",
    $top: String(MAX_ITEMS),
    $select: "id,name,asMadeRegisteredAt",
  });
  return `${base}?${q.toString()}`;
}

export function parseFrlJson(json: unknown): FeedItem[] {
  const value = (json as { value?: unknown })?.value;
  if (!Array.isArray(value)) throw new Error("Register API returned no list");
  return value.flatMap((r) => {
    const row = r as { id?: unknown; name?: unknown; asMadeRegisteredAt?: unknown };
    if (typeof row.id !== "string" || typeof row.name !== "string") return [];
    return [{
      title: row.name,
      url: `https://www.legislation.gov.au/${row.id}/asmade`,
      summary: `New Act registered on the Federal Register of Legislation (${row.id}).`,
      published: toIsoDate(typeof row.asMadeRegisteredAt === "string" ? `${row.asMadeRegisteredAt.slice(0, 19)}Z` : null),
    }];
  });
}

export async function fetchSource(src: RegSource): Promise<SourceResult> {
  const url = src.kind === "frl_api" ? frlQueryUrl(src.fetchUrl) : src.fetchUrl;
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept:
          src.kind === "rss"
            ? "application/rss+xml, application/atom+xml, application/xml, text/xml"
            : src.kind === "asic_json" || src.kind === "frl_api"
              ? "application/json"
              : "text/html",
      },
      signal: AbortSignal.timeout(20_000),
    });
    // A 401/403 is the regulator declining automated access. Rose respects
    // that (no browser disguise); the Regulatory page links the source so a
    // person can open it themselves, like the AustLII user-only path.
    if (res.status === 401 || res.status === 403) {
      return {
        items: [],
        error: `Declines automated access (HTTP ${res.status}) — open the page to check it yourself`,
      };
    }
    if (!res.ok) return { items: [], error: `HTTP ${res.status}` };
    const body = await res.text();
    const items =
      src.kind === "rss"
        ? parseRss(body)
        : src.kind === "asic_json"
          ? parseAsicJson(JSON.parse(body))
          : src.kind === "frl_api"
            ? parseFrlJson(JSON.parse(body))
            : src.kind === "oaic_page"
              ? parseOaicPage(body)
              : parseFwoPage(body);
    // A page that loads but yields nothing is a reader that needs fixing
    // (the site changed); an empty feed is just a quiet feed.
    if (items.length === 0 && src.kind !== "rss" && src.kind !== "frl_api") {
      return { items, error: "Page loaded but no releases were found — the site layout may have changed" };
    }
    return { items, error: null };
  } catch (err) {
    return { items: [], error: err instanceof Error ? err.message : String(err) };
  }
}
