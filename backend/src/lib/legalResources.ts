/**
 * Combined "Legal resources" list for the Library → Legal resources tab.
 *
 * Merges the two design docs that previously lived separately at the repo
 * root:
 *   - australian-legal-sources-map.md  (what data sources exist, per
 *     jurisdiction, for legislation + case law, and their licence status)
 *   - citation-verification-gate.md    (how Rose validates a citation
 *     against those sources without breaching AustLII's / Jade's terms)
 *
 * Each entry is classified by how Rose can actually use it *today*:
 *
 *   "ai_auto_fetched"      Rose's own server fetches this automatically
 *                          (e.g. curated official RSS feeds for Regwatch).
 *   "ai_when_jade_approved" Only usable by the AI when an admin has turned
 *                          on `jade_access_approved` (BarNet written
 *                          permission obtained). When OFF, this source is
 *                          NOT queried by the AI at all — falls back to
 *                          human/manual use of AustLII instead.
 *   "user_only"            Rose never fetches, scrapes or frames this
 *                          source. The user opens it themselves in their
 *                          own browser and (for citations) records a
 *                          verified/not-verified outcome; only that
 *                          boolean reaches the AI (see
 *                          lib/verification/assertionCheck.ts).
 *
 * Nothing here is fetched by this module — it is a reference list only.
 */

export type ResourceCategory =
    | "validation" // case/legislation citation validation sources
    | "legislation" // official legislation registers, per jurisdiction
    | "case_law" // official/first-party case law sources, per jurisdiction
    | "regulatory_feed" // curated official RSS feeds (Regwatch, C018)
    | "case_study"; // authorities a specific teaching case study relies on

export type ResourceAccessMode =
    | "ai_auto_fetched"
    | "ai_when_jade_approved"
    | "user_only";

export type LegalResource = {
    id: string;
    category: ResourceCategory;
    jurisdiction: string; // "Cth", "NSW", "VIC", ..., "NZ", "All AU/NZ", "US (Federal)", "US (Delaware)"
    title: string;
    url: string;
    access: ResourceAccessMode;
    /** Short human-readable note: licence status, coverage caveat, etc. */
    note?: string;
};

export const LEGAL_RESOURCES: LegalResource[] = [
    // ── Validation sources (how Rose checks a citation is real) ──────────
    {
        id: "val_jade",
        category: "validation",
        jurisdiction: "All AU/NZ",
        title: "Jade.io (BarNet) — case law & legislation search, citation validation, judgment fetch",
        url: "https://jade.io/",
        access: "ai_when_jade_approved",
        note: "Requires BarNet's prior written permission (admin toggle 'Jade access approved'). When off, Rose never calls Jade.",
    },
    {
        id: "val_austlii",
        category: "validation",
        jurisdiction: "All AU/NZ",
        title: "AustLII — manual citation verification (search link only)",
        url: "https://www.austlii.edu.au/",
        access: "user_only",
        note: "Rose computes an outbound search link only; never fetches, scrapes or frames AustLII. The user opens it, reviews it, and records verified/not_verified themselves. Always the default fallback when Jade access is off.",
    },

    // ── Foundational open corpus (recommended base layer — not yet ingested) ──
    {
        id: "corpus_oalc",
        category: "case_law",
        jurisdiction: "All AU",
        title: "Open Australian Legal Corpus (OALC) — Cth/NSW/QLD/WA/SA/TAS legislation + HCA, Federal Court family, all NSW case law",
        url: "https://huggingface.co/datasets/isaacus/open-australian-legal-corpus",
        access: "user_only",
        note: "CC BY 4.0 compilation; permission-cleared per source. Not yet ingested into Rose — reference/candidate dataset for future automated use, not a live AI tool today.",
    },

    // ── Legislation — official registers, per jurisdiction ───────────────
    {
        id: "leg_cth",
        category: "legislation",
        jurisdiction: "Cth",
        title: "Federal Register of Legislation",
        url: "https://www.legislation.gov.au/",
        access: "user_only",
        note: "CC BY 4.0 (open). Included in OALC. Not yet wired into Rose as a live tool.",
    },
    {
        id: "leg_nsw",
        category: "legislation",
        jurisdiction: "NSW",
        title: "NSW legislation register",
        url: "https://legislation.nsw.gov.au/",
        access: "user_only",
        note: "Crown copyright; OALC has permission — verify computational-reuse terms before automated use.",
    },
    {
        id: "leg_qld",
        category: "legislation",
        jurisdiction: "QLD",
        title: "Queensland legislation register",
        url: "https://www.legislation.qld.gov.au/",
        access: "user_only",
        note: "CC BY 4.0 (open, QLD Government default). Included in OALC.",
    },
    {
        id: "leg_wa",
        category: "legislation",
        jurisdiction: "WA",
        title: "Western Australia legislation register",
        url: "https://www.legislation.wa.gov.au/",
        access: "user_only",
        note: "Crown copyright; OALC has permission — verify.",
    },
    {
        id: "leg_sa",
        category: "legislation",
        jurisdiction: "SA",
        title: "South Australia legislation register",
        url: "https://www.legislation.sa.gov.au/",
        access: "user_only",
        note: "Crown copyright; OALC has permission — verify.",
    },
    {
        id: "leg_tas",
        category: "legislation",
        jurisdiction: "TAS",
        title: "Tasmania legislation register (EnAct)",
        url: "https://www.legislation.tas.gov.au/",
        access: "user_only",
        note: "Crown copyright; OALC has permission — verify.",
    },
    {
        id: "leg_vic",
        category: "legislation",
        jurisdiction: "VIC",
        title: "Victoria legislation register",
        url: "https://www.legislation.vic.gov.au/",
        access: "user_only",
        note: "© State of Victoria — “personal use only”, not openly licensed. Gap in OALC. Contact ocpc@vic.gov.au for reuse permission.",
    },
    {
        id: "leg_act",
        category: "legislation",
        jurisdiction: "ACT",
        title: "ACT legislation register",
        url: "https://www.legislation.act.gov.au/",
        access: "user_only",
        note: "© ACT Government, “all rights reserved” — verify reuse terms. Gap in OALC. Contact pco@act.gov.au.",
    },
    {
        id: "leg_nt",
        category: "legislation",
        jurisdiction: "NT",
        title: "NT legislation register",
        url: "https://legislation.nt.gov.au/",
        access: "user_only",
        note: "Crown copyright — verify current notice. Gap in OALC.",
    },
    {
        id: "leg_nz",
        category: "legislation",
        jurisdiction: "NZ",
        title: "New Zealand Legislation",
        url: "https://www.legislation.govt.nz/",
        access: "user_only",
    },

    {
        id: "us_uscode",
        category: "legislation",
        jurisdiction: "US (Federal)",
        title: "United States Code — Office of the Law Revision Counsel",
        url: "https://uscode.house.gov/",
        access: "user_only",
        note: "Official compilation of US federal statutes (incl. Securities Act 1933 at 15 U.S.C. ch 2A; Internal Revenue Code at title 26).",
    },
    {
        id: "us_ecfr",
        category: "legislation",
        jurisdiction: "US (Federal)",
        title: "Electronic Code of Federal Regulations (eCFR)",
        url: "https://www.ecfr.gov/",
        access: "user_only",
        note: "Current federal regulations, incl. SEC Regulation D (17 CFR 230.500–508) and CFIUS rules (31 CFR Part 800).",
    },
    {
        id: "us_de_code",
        category: "legislation",
        jurisdiction: "US (Delaware)",
        title: "Delaware Code Online — Title 8, Chapter 1: General Corporation Law (DGCL)",
        url: "https://delcode.delaware.gov/title8/c001/index.html",
        access: "user_only",
        note: "Official Delaware statute site. The law that governs a Delaware parent company's charter, stock classes, voting and appraisal rights.",
    },

    // ── Case law — official/first-party sources, per jurisdiction ────────
    {
        id: "case_hca",
        category: "case_law",
        jurisdiction: "Cth",
        title: "High Court of Australia — judgments database",
        url: "https://eresources.hcourt.gov.au/",
        access: "user_only",
        note: "Crown copyright. Included in OALC (all HCA decisions).",
    },
    {
        id: "case_fca",
        category: "case_law",
        jurisdiction: "Cth",
        title: "Federal Court of Australia — Digital Law Library (Judgments)",
        url: "https://www.fedcourt.gov.au/digital-law-library/judgments/search",
        access: "user_only",
        note: "Crown copyright. Included in OALC (Federal Court family).",
    },
    {
        id: "case_comcourts",
        category: "case_law",
        jurisdiction: "Cth",
        title: "Federal Circuit & Family Court — Commonwealth Courts Portal",
        url: "https://www.comcourts.gov.au/",
        access: "user_only",
        note: "Not fully covered by OALC.",
    },
    {
        id: "case_art",
        category: "case_law",
        jurisdiction: "Cth",
        title: "Administrative Review Tribunal (ART) — decisions",
        url: "https://www.art.gov.au/",
        access: "user_only",
        note: "Replaced the AAT on 14 Oct 2024; publishes significant decisions.",
    },
    {
        id: "case_fwc",
        category: "case_law",
        jurisdiction: "Cth",
        title: "Fair Work Commission — Find decisions and orders",
        url: "https://www.fwc.gov.au/hearings-decisions/find-decisions-and-orders",
        access: "user_only",
        note: "Decisions since 1 Jan 2003; pre-2003 only via AustLII.",
    },
    {
        id: "case_nsw",
        category: "case_law",
        jurisdiction: "NSW",
        title: "NSW Caselaw",
        url: "https://www.caselaw.nsw.gov.au/",
        access: "user_only",
        note: "Best official state portal; all NSW courts + tribunals. Included in OALC.",
    },
    {
        id: "case_vic",
        category: "case_law",
        jurisdiction: "VIC",
        title: "Supreme Court of Victoria — judgments",
        url: "https://www.supremecourt.vic.gov.au/",
        access: "user_only",
        note: "Selected judgments only; full historical text previously only on AustLII. Gap in OALC.",
    },
    {
        id: "case_qld",
        category: "case_law",
        jurisdiction: "QLD",
        title: "Supreme Court Library Qld CaseLaw (SCLQ)",
        url: "https://www.sclqld.org.au/caselaw",
        access: "user_only",
        note: "Official publisher of unreported QLD judgments; published within 24h.",
    },
    {
        id: "case_wa",
        category: "case_law",
        jurisdiction: "WA",
        title: "eCourts Portal of Western Australia",
        url: "https://ecourts.justice.wa.gov.au/",
        access: "user_only",
        note: "Crown copyright.",
    },
    {
        id: "case_sa",
        category: "case_law",
        jurisdiction: "SA",
        title: "Courts Administration Authority SA — judgments",
        url: "https://www.courts.sa.gov.au/",
        access: "user_only",
        note: "Selected judgments only.",
    },
    {
        id: "case_tas",
        category: "case_law",
        jurisdiction: "TAS",
        title: "Supreme Court of Tasmania — judgments",
        url: "https://www.supremecourt.tas.gov.au/",
        access: "user_only",
        note: "Selected judgments only.",
    },
    {
        id: "case_act",
        category: "case_law",
        jurisdiction: "ACT",
        title: "ACT Courts — Supreme & Magistrates judgments",
        url: "https://www.courts.act.gov.au/",
        access: "user_only",
        note: "Crown copyright.",
    },
    {
        id: "case_nt",
        category: "case_law",
        jurisdiction: "NT",
        title: "Supreme Court of the Northern Territory — judgments",
        url: "https://supremecourt.nt.gov.au/",
        access: "user_only",
        note: "Selected judgments only.",
    },

    {
        id: "us_case_delaware",
        category: "case_law",
        jurisdiction: "US (Delaware)",
        title: "Delaware Courts — opinions and orders (Supreme Court, Court of Chancery, Superior Court)",
        url: "https://courts.delaware.gov/opinions/",
        access: "user_only",
        note: "Official first-party source for Delaware corporate-law judgments.",
    },
    {
        id: "us_case_scotus",
        category: "case_law",
        jurisdiction: "US (Federal)",
        title: "Supreme Court of the United States — opinions",
        url: "https://www.supremecourt.gov/opinions/opinions.aspx",
        access: "user_only",
        note: "Official opinions of the US Supreme Court.",
    },
    {
        id: "us_case_courtlistener",
        category: "case_law",
        jurisdiction: "US (All)",
        title: "CourtListener (Free Law Project) — US federal and state case law",
        url: "https://www.courtlistener.com/",
        access: "user_only",
        note: "Free, non-profit case-law search. Not connected to Rose's AI tools — open it yourself.",
    },
    {
        id: "us_case_justia",
        category: "case_law",
        jurisdiction: "US (All)",
        title: "Justia — US federal and state case law",
        url: "https://law.justia.com/cases/",
        access: "user_only",
        note: "Free case-law collection with opinion summaries.",
    },

    // ── Case-study authorities — Ostrel AI (Delaware flip & Series A) ─
    {
        id: "os_dgcl_141",
        category: "case_study",
        jurisdiction: "US (Delaware)",
        title: "Ostrel — DGCL Subchapter IV (§ 141: board of directors)",
        url: "https://delcode.delaware.gov/title8/c001/sc04/index.html",
        access: "user_only",
        note: "Board composition and powers — relevant to the Series A board terms.",
    },
    {
        id: "os_dgcl_151",
        category: "case_study",
        jurisdiction: "US (Delaware)",
        title: "Ostrel — DGCL Subchapter V (§ 151: classes and series of stock)",
        url: "https://delcode.delaware.gov/title8/c001/sc05/index.html",
        access: "user_only",
        note: "Preferred-stock rights must be set out in the charter (Series A and Series A-1).",
    },
    {
        id: "os_dgcl_218",
        category: "case_study",
        jurisdiction: "US (Delaware)",
        title: "Ostrel — DGCL Subchapter VII (§ 218: voting agreements)",
        url: "https://delcode.delaware.gov/title8/c001/sc07/index.html",
        access: "user_only",
        note: "Board-designation and drag-along covenants in the Voting Agreement.",
    },
    {
        id: "os_dgcl_242",
        category: "case_study",
        jurisdiction: "US (Delaware)",
        title: "Ostrel — DGCL Subchapter VIII (§ 242: amending the certificate of incorporation)",
        url: "https://delcode.delaware.gov/title8/c001/sc08/index.html",
        access: "user_only",
        note: "Class votes on charter amendments, incl. the § 242(b)(2) opt-out in the restated charter.",
    },
    {
        id: "os_dgcl_262",
        category: "case_study",
        jurisdiction: "US (Delaware)",
        title: "Ostrel — DGCL Subchapter IX (§ 262: appraisal rights)",
        url: "https://delcode.delaware.gov/title8/c001/sc09/index.html",
        access: "user_only",
        note: "Appraisal rights and drag-along waivers (see Halpin v Riverstone).",
    },
    {
        id: "os_securities_act_4a2",
        category: "case_study",
        jurisdiction: "US (Federal)",
        title: "Ostrel — Securities Act of 1933 § 4(a)(2), 15 U.S.C. § 77d (private-placement exemption)",
        url: "https://www.law.cornell.edu/uscode/text/15/77d",
        access: "user_only",
        note: "Exemption relied on for the Series A private placement. US counsel's issue.",
    },
    {
        id: "os_reg_d_506",
        category: "case_study",
        jurisdiction: "US (Federal)",
        title: "Ostrel — SEC Regulation D, Rule 506, 17 CFR § 230.506",
        url: "https://www.ecfr.gov/current/title-17/section-230.506",
        access: "user_only",
        note: "Safe harbour for the private placement; Form D filed after closing. US counsel's issue.",
    },
    {
        id: "os_irc_83",
        category: "case_study",
        jurisdiction: "US (Federal)",
        title: "Ostrel — Internal Revenue Code § 83 (incl. the § 83(b) election), 26 U.S.C. § 83",
        url: "https://www.law.cornell.edu/uscode/text/26/83",
        access: "user_only",
        note: "Relevant to a US-person founder receiving restricted stock in the flip. US tax advisers' issue, not K&S's.",
    },
    {
        id: "os_irc_409a",
        category: "case_study",
        jurisdiction: "US (Federal)",
        title: "Ostrel — Internal Revenue Code § 409A, 26 U.S.C. § 409A",
        url: "https://www.law.cornell.edu/uscode/text/26/409A",
        access: "user_only",
        note: "Option strike-price valuation after the round. US tax advisers' issue.",
    },
    {
        id: "os_irc_1202",
        category: "case_study",
        jurisdiction: "US (Federal)",
        title: "Ostrel — Internal Revenue Code § 1202 (qualified small business stock), 26 U.S.C. § 1202",
        url: "https://www.law.cornell.edu/uscode/text/26/1202",
        access: "user_only",
        note: "Cited in Vanguard's playbook; relevance to Australian-resident holders is limited. US tax advisers' issue.",
    },
    {
        id: "os_cfius_800",
        category: "case_study",
        jurisdiction: "US (Federal)",
        title: "Ostrel — CFIUS regulations, 31 CFR Part 800",
        url: "https://www.ecfr.gov/current/title-31/part-800",
        access: "user_only",
        note: "Foreign-investment review rules cited in Vanguard's playbook.",
    },
    {
        id: "os_outbound_850",
        category: "case_study",
        jurisdiction: "US (Federal)",
        title: "Ostrel — Outbound Investment Security Program, 31 CFR Part 850",
        url: "https://www.ecfr.gov/current/title-31/part-850",
        access: "user_only",
        note: "US outbound-investment rules cited in Vanguard's playbook.",
    },
    {
        id: "os_siga",
        category: "case_study",
        jurisdiction: "US (Delaware)",
        title: "Ostrel — SIGA Technologies, Inc v PharmAthene, Inc, 67 A.3d 330 (Del 2013)",
        url: "https://delawaresupremecourtopinions.justia.com/2013/05/28/siga-technologies-inc-v-pharmathene-inc",
        access: "user_only",
        note: "Express obligation to negotiate in good faith on a term sheet held enforceable; expectation damages available. Justia summary — verify against the official opinion.",
    },
    {
        id: "os_halpin",
        category: "case_study",
        jurisdiction: "US (Delaware)",
        title: "Ostrel — Halpin v Riverstone National, Inc, C.A. No. 9796-VCG (Del Ch, 26 Feb 2015)",
        url: "https://www.potteranderson.com/insights/cases/Halpin_v_Riverstone_National_2_26_15",
        access: "user_only",
        note: "Drag-along not properly exercised before the merger, so minority holders kept appraisal rights. Law-firm case summary — the full opinion is on the Delaware Courts site.",
    },
    {
        id: "os_nvca",
        category: "case_study",
        jurisdiction: "US (All)",
        title: "Ostrel — NVCA Model Legal Documents",
        url: "https://nvca.org/model-legal-documents/",
        access: "user_only",
        note: "Industry-standard US venture financing templates (charter, SPA, IRA, Voting, ROFR/Co-Sale).",
    },
    {
        id: "os_corps_act",
        category: "case_study",
        jurisdiction: "Cth",
        title: "Ostrel — Corporations Act 2001 (Cth)",
        url: "https://www.legislation.gov.au/C2004A00818/latest/text",
        access: "user_only",
        note: "Share exchange, pre-emption, ASIC notifications, s 187 (directors of wholly owned subsidiaries), employee share scheme relief (Pt 7.12 Div 1A).",
    },
    {
        id: "os_copyright_act",
        category: "case_study",
        jurisdiction: "Cth",
        title: "Ostrel — Copyright Act 1968 (Cth)",
        url: "https://www.legislation.gov.au/C1968A00063/latest/text",
        access: "user_only",
        note: "Ownership (s 35), assignment in writing (ss 196–197) and moral-rights consents (Pt IX) for Australian contributors.",
    },
    {
        id: "os_itaa97",
        category: "case_study",
        jurisdiction: "Cth",
        title: "Ostrel — Income Tax Assessment Act 1997 (Cth)",
        url: "https://www.legislation.gov.au/C2004A05138/latest/text",
        access: "user_only",
        note: "Scrip-for-scrip rollover (Subdiv 124-M) and employee share schemes (Div 83A). Tax advisers' issue, not K&S's.",
    },
    {
        id: "os_fata",
        category: "case_study",
        jurisdiction: "Cth",
        title: "Ostrel — Foreign Acquisitions and Takeovers Act 1975 (Cth)",
        url: "https://www.legislation.gov.au/C2004A01402/latest/text",
        access: "user_only",
        note: "FIRB check on the Delaware parent acquiring the Pty Ltd.",
    },
    {
        id: "os_privacy_act",
        category: "case_study",
        jurisdiction: "Cth",
        title: "Ostrel — Privacy Act 1988 (Cth) (APP 8: cross-border disclosure)",
        url: "https://www.legislation.gov.au/C2004A03712/latest/text",
        access: "user_only",
        note: "Customer personal information disclosed to the US parent.",
    },
    {
        id: "os_lpul",
        category: "case_study",
        jurisdiction: "NSW",
        title: "Ostrel — Legal Profession Uniform Law (NSW)",
        url: "https://legislation.nsw.gov.au/view/html/inforce/current/act-2014-16a",
        access: "user_only",
        note: "Costs disclosure and fee arrangements (Pt 4.3) — Week 8 ethics scenarios.",
    },
    {
        id: "os_ascr",
        category: "case_study",
        jurisdiction: "NSW",
        title: "Ostrel — Legal Profession Uniform Law Australian Solicitors' Conduct Rules 2015",
        url: "https://legislation.nsw.gov.au/view/html/inforce/current/sl-2015-0244",
        access: "user_only",
        note: "Duties to the client, confidentiality and conflicts — Week 8 ethics scenarios.",
    },
    {
        id: "os_restraints",
        category: "case_study",
        jurisdiction: "NSW",
        title: "Ostrel — Restraints of Trade Act 1976 (NSW)",
        url: "https://legislation.nsw.gov.au/view/whole/html/inforce/current/act-1976-067",
        access: "user_only",
        note: "Reading down of restraints — relevant to the founder non-compete in the term sheet.",
    },

    // ── Regulatory monitoring sources (Regwatch, C018) ────────────────────
    // 21 Dec 2026: most regulators dropped their RSS feeds; Rose now reads
    // each one's public media-release page, data list or API — see
    // lib/regwatch/sources.ts. These links are the pages a person opens.
    {
        id: "reg_frl",
        category: "regulatory_feed",
        jurisdiction: "Cth",
        title: "Federal Register of Legislation — new Acts",
        url: "https://www.legislation.gov.au/search/registrationdate(today-7,today)/collection(act)/sort(registeredat%20desc)",
        access: "ai_auto_fetched",
        note: "Read automatically by Rose's Regwatch scanner (6-hourly) via the Register's public API.",
    },
    {
        id: "reg_asic",
        category: "regulatory_feed",
        jurisdiction: "Cth",
        title: "ASIC media releases",
        url: "https://www.asic.gov.au/newsroom/media-releases",
        access: "ai_auto_fetched",
    },
    {
        id: "reg_accc",
        category: "regulatory_feed",
        jurisdiction: "Cth",
        title: "ACCC media releases",
        url: "https://www.accc.gov.au/news-centre",
        access: "ai_auto_fetched",
        note: "Read from the ACCC's RSS feed, which is currently empty.",
    },
    {
        id: "reg_oaic",
        category: "regulatory_feed",
        jurisdiction: "Cth",
        title: "OAIC media centre",
        url: "https://www.oaic.gov.au/news/media-centre",
        access: "ai_auto_fetched",
    },
    {
        id: "reg_apra",
        category: "regulatory_feed",
        jurisdiction: "Cth",
        title: "APRA news (RSS)",
        url: "https://www.apra.gov.au/rss.xml",
        access: "ai_auto_fetched",
    },
    {
        id: "reg_fwo",
        category: "regulatory_feed",
        jurisdiction: "Cth",
        title: "Fair Work Ombudsman media releases",
        url: "https://www.fairwork.gov.au/newsroom/media-releases",
        access: "ai_auto_fetched",
    },
];

export type ResolvedLegalResource = LegalResource & {
    aiAccessible: boolean;
    accessLabel: string;
};

/**
 * Resolve each resource's *current* AI-accessibility given the live
 * `jade_access_approved` app setting, so the Library page always reflects
 * reality rather than a snapshot.
 */
export function resolveLegalResources(
    jadeApproved: boolean,
): ResolvedLegalResource[] {
    return LEGAL_RESOURCES.map((r) => {
        if (r.access === "ai_auto_fetched") {
            return {
                ...r,
                aiAccessible: true,
                accessLabel: "AI-accessible — fetched automatically by Rose",
            };
        }
        if (r.access === "ai_when_jade_approved") {
            return jadeApproved
                ? {
                      ...r,
                      aiAccessible: true,
                      accessLabel: "AI-accessible — Jade.io (access approved)",
                  }
                : {
                      ...r,
                      aiAccessible: false,
                      accessLabel:
                          "User-only right now — Jade access is not approved; Rose falls back to an AustLII search link the user must open and verify themselves",
                  };
        }
        return {
            ...r,
            aiAccessible: false,
            accessLabel:
                "User-only — Rose never fetches this source; open it yourself and (for citations) record the verified/not-verified outcome",
        };
    });
}
