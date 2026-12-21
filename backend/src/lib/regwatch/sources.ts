/**
 * C018 — Curated official sources for regulatory monitoring.
 *
 * 21 Dec 2026: most regulators had dropped or broken their RSS feeds (the new
 * Federal Register has none, ASIC is email-only, OAIC's feed lists titles
 * with no links, Fair Work's feed is gone), so the scanner went quiet without
 * anyone noticing. Each source now says HOW it is read:
 *  - "rss"       a real RSS/Atom feed;
 *  - "asic_json" the JSON list ASIC's own newsroom page loads;
 *  - "frl_api"   the Federal Register's public OData API (new Acts);
 *  - "oaic_page" / "fwo_page"  the regulator's public media-release page.
 * Every read records its outcome in regwatch_source_status, shown on the
 * Regulatory page, so a broken source is visible at once.
 *
 * Public government pages and APIs only — no AustLII, nothing behind a login.
 */

export type RegSourceKind = "rss" | "asic_json" | "frl_api" | "oaic_page" | "fwo_page";

export type RegSource = {
  id: string;
  label: string;
  jurisdiction: string;
  kind: RegSourceKind;
  /** What the scanner fetches. */
  fetchUrl: string;
  /** The page a person would open to see the same list. */
  url: string;
};

export const REG_SOURCES: RegSource[] = [
  {
    id: "frl_new_acts",
    label: "Federal Register of Legislation — new Acts",
    jurisdiction: "Cth",
    kind: "frl_api",
    fetchUrl: "https://api.prod.legislation.gov.au/v1/titles",
    url: "https://www.legislation.gov.au/search/registrationdate(today-7,today)/collection(act)/sort(registeredat%20desc)",
  },
  {
    id: "asic_media",
    label: "ASIC media releases",
    jurisdiction: "Cth",
    kind: "asic_json",
    fetchUrl: "https://download.asic.gov.au/asic-nga/data/newsroom/newsroom-mr-latest.json",
    url: "https://www.asic.gov.au/newsroom/media-releases",
  },
  {
    id: "accc_media",
    label: "ACCC media releases",
    jurisdiction: "Cth",
    kind: "rss",
    fetchUrl: "https://www.accc.gov.au/rss/media_releases.xml",
    url: "https://www.accc.gov.au/news-centre",
  },
  {
    id: "oaic_news",
    label: "OAIC media centre",
    jurisdiction: "Cth",
    kind: "oaic_page",
    fetchUrl: "https://www.oaic.gov.au/news/media-centre",
    url: "https://www.oaic.gov.au/news/media-centre",
  },
  {
    id: "apra_news",
    label: "APRA news",
    jurisdiction: "Cth",
    kind: "rss",
    fetchUrl: "https://www.apra.gov.au/rss.xml",
    url: "https://www.apra.gov.au/news-and-publications",
  },
  {
    id: "fwo_media",
    label: "Fair Work Ombudsman media releases",
    jurisdiction: "Cth",
    kind: "fwo_page",
    fetchUrl: "https://www.fairwork.gov.au/newsroom/media-releases",
    url: "https://www.fairwork.gov.au/newsroom/media-releases",
  },
  // NZ Legislation dropped (21 Dec 2026): the new legislation.govt.nz issues
  // feeds only against a per-user API key, and no watch used it.
];

export function getRegSource(id: string): RegSource | undefined {
  return REG_SOURCES.find((s) => s.id === id);
}
