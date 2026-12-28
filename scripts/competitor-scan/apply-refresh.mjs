// One-off register update for the weekly competitor refresh (scan 20, 2026-08-07).
// Appends confirmed new vendor announcements, ages prior "new" entries to "seen",
// bumps scanCount/lastScan/nextId. Safe to delete after running.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const path = join(here, "register.json");
const reg = JSON.parse(readFileSync(path, "utf8"));

const thisScan = reg.scanCount + 1;

const NEW = [
  // ---------------- Harvey (help.harvey.ai release notes) ----------------
  {
    vendor: "Harvey",
    category: "Analytics & admin",
    date: "2026-08",
    title: "Command Center goes live — adoption analytics, peer benchmarking and natural-language querying of workspace data",
    description:
      "A dedicated analytics and intelligence workspace for admins: track adoption, benchmark the organisation against peers, and query workspace data directly. Ships the capability first announced in May.",
    mikeAngle:
      "Mike already has Admin → Analytics over query_costs (KPIs, cost by model/feature, cohorts). The unbuilt half is letting an admin ask questions of that data in natural language.",
    url: "https://help.harvey.ai/release-notes/command-center",
  },
  {
    vendor: "Harvey",
    category: "Platform & models",
    date: "2026-08",
    title: "Mistral added as a model provider (Mistral Medium 3.5)",
    description:
      "Harvey now supports Mistral as a model provider, giving teams access to Mistral Medium 3.5 through the model selector.",
    mikeAngle:
      "Mike's MODEL_REGISTRY is data-driven and already has an OpenAI-compatible adapter (used for Kimi K3) — adding Mistral is a registry entry plus a base URL.",
    url: "https://help.harvey.ai/release-notes/mistral-model-access",
  },
  {
    vendor: "Harvey",
    category: "Platform & models",
    date: "2026-08",
    title: "Fable 5 available in the model selector",
    description:
      "Fable 5 is now available as a model provider in Harvey for workspaces that request it.",
    mikeAngle:
      "Mike's student allow-list is claude-haiku-4-5 / kimi-k3 / claude-sonnet-4-6 / gemini-3.5-flash — Fable 5 is a candidate for the admin-only tier.",
    url: "https://help.harvey.ai/release-notes/fable-5-model-access",
  },
  {
    vendor: "Harvey",
    category: "Agents & workflows",
    date: "2026-08",
    title: "DeepL becomes the default translation provider for the Translate workflow",
    description:
      "DeepL now backs the Translate Into Another Language workflow and the Word add-in Translate screen in US and EU workspaces — a specialist tool swapped in behind a workflow step rather than an LLM prompt.",
    mikeAngle:
      "Worth noting as a pattern: a blueprint step can call a purpose-built tool instead of the model. Mike's toolDispatcher already supports this shape.",
    url: "https://help.harvey.ai/release-notes/deepl-translation-support",
  },
  {
    vendor: "Harvey",
    category: "Mobile & integrations",
    date: "2026-08",
    title: "Multi-source query on mobile — search two knowledge sources at once",
    description:
      "Mobile users can query across two knowledge sources simultaneously to find, compare and continue work away from the desk.",
    url: "https://help.harvey.ai/release-notes/multi-source-query-on-mobile",
  },
  {
    vendor: "Harvey",
    category: "Research & citations",
    date: "2026-07",
    title: "100+ new licensed legal research sources added in a single month (Tirant lo Blanch ES/MX, Otto Schmidt DE, Wolters Kluwer US, FromCounsel UK)",
    description:
      "Four separate 'new legal research sources' drops (21, 24 and 31 July) plus named publisher deals for Spain, Mexico, Germany, the US and UK restructuring & insolvency. Consolidated here as one entry — the pattern is the story, not any single source.",
    mikeAngle:
      "This is the licensed-content moat, and it is exactly the constraint Mike lives under: Jade.io automated access needs BarNet's written permission, and AustLII is human-validated only. Worth tracking as competitive context rather than as something to build.",
    url: "https://help.harvey.ai/release-notes/new-legal-research-sources-july-31-2026",
  },
  {
    vendor: "Harvey",
    category: "Mobile & integrations",
    date: "2026-07",
    title: "Aderant integration — auto-generate draft billing narratives from work done in Harvey",
    description:
      "Work performed in Harvey produces draft billing narratives delivered to Aderant's iTimekeep for human review and approval.",
    mikeAngle:
      "Strongest build candidate in this batch. Kendry & Slate already has ks.time_entries with performed_by, and agent runs already persist per-step reasoning and sources — a narrative draft written from a completed run into a K&S time entry is a short hop, and it is directly on the Week-8 contemporaneous-time theme.",
    url: "https://help.harvey.ai/release-notes/aderant-integration",
  },
  {
    vendor: "Harvey",
    category: "Drafting",
    date: "2026-07",
    title: "Notepad — multi-draft editor with dedicated email UI, one-click Word conversion and save-to-Vault",
    description:
      "The draft editor is renamed Notepad and now routes to the right drafting experience automatically, supports multiple drafts side by side, has a purpose-built email composer, and saves drafts into Vault.",
    mikeAngle:
      "Mike exports agent output to DOCX/PDF/MD but has no persistent editable draft surface between chat and export.",
    url: "https://help.harvey.ai/release-notes/notepad",
  },
  {
    vendor: "Harvey",
    category: "Analytics & admin",
    date: "2026-07",
    title: "Spaces activity feed — who has access to what, plus a timestamped action log",
    description:
      "Space admins get a single view of access across Shared Spaces and a timestamped log of key actions, intended for access reviews and investigations.",
    mikeAngle:
      "Mike's audit log (recordAudit + Admin → Audit) captures the events; what is missing is the per-project 'who can see this' view alongside them.",
    url: "https://help.harvey.ai/release-notes/spaces-activity-feed",
  },
  {
    vendor: "Harvey",
    category: "Analytics & admin",
    date: "2026-07",
    title: "Per-party access levels in Shared Spaces",
    description:
      "A resource owner can set what each organisation in a shared Space may view, edit or run — access granted per counterparty rather than per user.",
    mikeAngle:
      "Mike's project_members roles (owner/editor/reviewer/viewer) are per-user. Per-organisation grants would be the multi-firm equivalent of the ethical wall.",
    url: "https://help.harvey.ai/release-notes/per-party-access-levels",
  },
  {
    vendor: "Harvey",
    category: "Document review & extraction",
    date: "2026-07",
    title: "Review table exports rebuilt — email on completion, dedicated exports view, reliable at any table size",
    description:
      "Exports now notify by email when ready, live in a dedicated view on the review table, and complete regardless of table size.",
    mikeAngle:
      "Mike's tabular exports run inline; large tables are the failure mode this fixes.",
    url: "https://help.harvey.ai/release-notes/improved-review-table-exports",
  },
  {
    vendor: "Harvey",
    category: "Platform & models",
    date: "2026-07",
    title: "Vault Recycle Bin — 30-day recovery window for deleted vaults",
    description:
      "Deleted vaults (by user action or retention policy) are recoverable for 30 days; authorised users can restore or purge early.",
    mikeAngle:
      "Mike has no soft delete anywhere — a student deleting a project or document loses it immediately, which is a real hazard for a 36-person cohort.",
    url: "https://help.harvey.ai/release-notes/vault-recycle-bin",
  },
  {
    vendor: "Harvey",
    category: "Knowledge & playbooks",
    date: "2026-07",
    title: "Playbook Builder upgrade — multi-source creation, higher-quality extraction, targeted rule refinement",
    description:
      "Playbook managers can build from several source documents at once, get better rule extraction, and refine individual rules rather than regenerating the playbook.",
    mikeAngle:
      "Mike built the conversational playbook builder (C002). This is the depth pass on it: per-rule refinement rather than whole-playbook regeneration.",
    url: "https://help.harvey.ai/release-notes/playbook-editor-and-testing-in-assistant",
  },
  {
    vendor: "Harvey",
    category: "Document review & extraction",
    date: "2026-07",
    title: "In-line editing for every review table cell",
    description:
      "Every cell in a review table is editable in place, without opening a side panel or extra clicks.",
    mikeAngle:
      "Mike has manual cell edit with AI-value provenance (C032) but it lives in TRSidePanel — in-grid editing is the UX gap.",
    url: "https://help.harvey.ai/release-notes/edit-any-review-table-cell-in-line",
  },
  {
    vendor: "Harvey",
    category: "Document review & extraction",
    date: "2026-07",
    title: "Email notifications when a review table finishes or is shared with you",
    description:
      "Users are emailed when a review table completes generating or when someone shares one with them, so they need not stay on the page.",
    mikeAngle:
      "Deliberate divergence: Mike's EMAILABLE_KINDS is empty by design (36 students × several runs each). The in-app bell already fires for tabular_review.",
    url: "https://help.harvey.ai/release-notes/review-table-email-notifications",
  },
  {
    vendor: "Harvey",
    category: "Document review & extraction",
    date: "2026-07",
    title: "Attach or edit a column's reference file from anywhere it is created",
    description:
      "A column's reference file can be set at the moment of creation — whether Assistant suggested the table, the Column Builder generated the columns, or the table is a step inside a workflow.",
    mikeAngle:
      "Mike shipped per-column reference_document_id (C031) in AddColumnModal only; the workflow-step and suggestion paths do not offer it.",
    url: "https://help.harvey.ai/release-notes/add-files-to-review-table-columns-from-anywhere",
  },
  {
    vendor: "Harvey",
    category: "Document review & extraction",
    date: "2026-07",
    title: "Assistant auto-populates review table instructions and column files",
    description:
      "When Assistant suggests a review table it now writes the table instructions and attaches a relevant file to a column itself, instead of handing the user an empty grid.",
    mikeAngle:
      "Mike's Assistant can create a Tabular Review but the user still writes every column prompt.",
    url: "https://help.harvey.ai/release-notes/assistant-auto-populates-review-table-instructions-and-files",
  },

  // ---------------- Legora ----------------
  {
    vendor: "Legora",
    category: "Research & citations",
    date: "2026-08",
    title: "US primary law now live natively in Legora",
    description:
      "Legora has brought high-quality US primary law directly into the platform, following its Qura acquisition and the Tinexta (Italy) content deal.",
    url: "https://legora.com/newsroom/top-quality-us-primary-law-now-live-in-legora",
  },
  {
    vendor: "Legora",
    category: "Document review & extraction",
    date: "2026-07",
    title: "Legora acquiring Wexler to bring fact intelligence into agentic legal work",
    description:
      "Wexler builds fact-extraction and chronology tooling for disputes; Legora is folding it into aOS so agents reason over an extracted fact base rather than raw documents.",
    mikeAngle:
      "Adjacent to Mike's Deep-verify assertion checking, which already decomposes an answer into assertions. A persistent per-matter fact base would give those assertions somewhere to live.",
    url: "https://legora.com/newsroom/legora-is-acquiring-wexler",
  },
  {
    vendor: "Legora",
    category: "Research & citations",
    date: "2026-07",
    title: "Exclusive Tinexta partnership brings the full corpus of Italian legal content into Legora",
    description:
      "An exclusive deal putting Italy's full legal corpus directly inside the platform rather than behind an outbound link.",
    mikeAngle:
      "The AU parallel is exactly Mike's open question: an exclusive publisher agreement is what would turn the Jade.io outbound-link fallback into a real in-product research source.",
    url: "https://legora.com/newsroom/legora-partners-with-tinexta",
  },
  {
    vendor: "Legora",
    category: "Enablement & other",
    date: "2026-08",
    title: "MinterEllison invests in firm-wide AI capability building with Legora (AU)",
    description:
      "One of Australia's largest independent firms describes embedding AI into legal and consulting delivery, with the emphasis on training its people rather than on the tool itself.",
    mikeAngle:
      "AU-market context and directly relevant to the teaching build — MinterEllison is a named partner in several of Josef's and UNSW's legal-tech programmes.",
    url: "https://legora.com/blog/how-minterellison-is-investing-in-its-people-to-build-ai-capability-and-transform-legal-delivery",
  },

  // ---------------- CoCounsel / Thomson Reuters ----------------
  {
    vendor: "CoCounsel",
    category: "Platform & models",
    date: "2026-07",
    title: "Thomson Reuters' own legal LLM now benchmarks among the world's best",
    description:
      "TR reports that the proprietary model it has been building (flagged by CEO Steve Hasker in June) now ranks near the top on public benchmarks and underpins CoCounsel.",
    mikeAngle:
      "Follow-on to C029 — the 'own model' has moved from stated intent to shipped and measured.",
    url: "https://www.thomsonreuters.com/en-us/posts/innovation/thomson-reuters-built-its-own-ai-model-that-now-ranks-among-the-worlds-best/",
  },
  {
    vendor: "CoCounsel",
    category: "Mobile & integrations",
    date: "2026-05",
    title: "TR + Anthropic: MCP connector puts CoCounsel Legal inside Claude, and next-gen CoCounsel is rebuilt on the Claude Agent SDK",
    description:
      "A Model Context Protocol integration lets a lawyer move from general-purpose Claude into citation-grounded CoCounsel workflows; separately, the next generation of CoCounsel Legal is built on Anthropic's Claude Agent SDK so it plans, selects tools and adapts mid-workflow.",
    mikeAngle:
      "Mike already exposes a Streamable-HTTP MCP server at /mcp-server with PAT auth (C007) — the same play, and a reason to keep that surface current. Backfilled: predates this refresh window but was never in the register.",
    url: "https://www.thomsonreuters.com/en/press-releases/2026/may/thomson-reuters-and-anthropic-expand-partnership-to-connect-claude-with-cocounsel-legal",
  },

  // ---------------- Hebbia ----------------
  {
    vendor: "Hebbia",
    category: "Agents & workflows",
    date: "2026-07",
    title: "Introducing Max — an AI 'team member' rather than an AI tool",
    description:
      "Hebbia's new flagship, positioned as the first AI team member built around how a firm actually works, sitting above Chat/Matrix/Projects rather than beside them.",
    mikeAngle:
      "Same framing shift as Legora aOS and CoCounsel Workspaces — the unit of product is moving from feature to colleague. Mike's agent runtime with roles is the equivalent primitive.",
    url: "https://www.hebbia.com/blog/introducing-max",
  },

  // ---------------- Eudia ----------------
  {
    vendor: "Eudia",
    category: "Mobile & integrations",
    date: "2026-06",
    title: "Eudia inside PowerPoint",
    description:
      "Eudia's assistant embedded in PowerPoint, completing an add-in set that already covers Outlook, Slack and the unified workspace.",
    url: "https://www.eudia.com/blog/eudia-launches-powerpoint-integration",
  },

  // ---------------- Litera ----------------
  {
    vendor: "Litera",
    category: "Analytics & admin",
    date: "2026-08",
    title: "Litera argues predictable pricing beats consumption-based legal AI",
    description:
      "An explicit counter-position to metered/consumption pricing (Legora moved Agent Pro to consumption in June), arguing fixed pricing is what firms can actually budget against.",
    mikeAngle:
      "Mike sits on the other side of this: per-query AUD cost in query_costs, per-user soft budgets that warn at 80% and never block. Useful framing for the Week-9 cost-transparency material.",
    url: "https://www.litera.com/blog/predictable-legal-ai-pricing-vs-consumption-based",
  },
  {
    vendor: "Litera",
    category: "Platform & models",
    date: "2026-08",
    title: "Published head-to-head evaluation of Claude Sonnet 5 vs Fable 5 on legal tasks in Lito",
    description:
      "Litera's Legal Knowledge Engineering team compares the two models on real legal tasks and publishes which to pick for which job, rather than just listing both in a selector.",
    mikeAngle:
      "Mike's student allow-list and per-feature defaults (title/tabular/main) are currently set on price and quota, not on measured legal-task quality. A small internal eval would make those defaults defensible.",
    url: "https://www.litera.com/blog/claude-sonnet-5-vs-fable-5-legal-work-lito",
  },

  // ---------------- Checkbox ----------------
  {
    vendor: "Checkbox",
    category: "Analytics & admin",
    date: "2026",
    title: "Checkbox builds a CRM for legal, with AI-powered intake and reporting",
    description:
      "Checkbox reframes the legal front door as a CRM for the legal function: intake, triage and reporting on one record of demand rather than a ticket queue.",
    mikeAngle:
      "Australian-founded vendor; the 'record of legal demand' idea maps onto Mike's Lists (list_items) and the K&S matter/task model.",
    url: "https://www.checkbox.ai/news/checkbox-paves-a-new-way-for-legal-work-by-building-a-crm-for-legal-and-ai-powered-intake-reporting",
  },
];

// 1. Age prior "new" entries to "seen".
let aged = 0;
for (const f of reg.features) {
  if (f.status === "new" && (f.firstSeenScan ?? 0) < thisScan) {
    f.status = "seen";
    aged++;
  }
}

// 2. Append new features, skipping any URL already seen.
let added = 0;
const skipped = [];
for (const item of NEW) {
  if (reg.seenUrls[item.url] || reg.features.some((f) => f.url === item.url)) {
    skipped.push(item.url);
    continue;
  }
  const id = "C" + String(reg.nextId).padStart(3, "0");
  reg.nextId += 1;
  reg.features.push({
    id,
    vendor: item.vendor,
    category: item.category,
    date: item.date,
    title: item.title,
    description: item.description,
    ...(item.mikeAngle ? { mikeAngle: item.mikeAngle } : {}),
    url: item.url,
    status: "new",
    firstSeenScan: thisScan,
  });
  reg.seenUrls[item.url] = true;
  added++;
}

// 3. Bump scan metadata.
reg.scanCount = thisScan;
reg.lastScan = new Date().toISOString();

writeFileSync(path, JSON.stringify(reg, null, 2) + "\n");
console.log(
  JSON.stringify(
    {
      scanCount: reg.scanCount,
      nextId: reg.nextId,
      added,
      aged,
      skipped,
      totalFeatures: reg.features.length,
    },
    null,
    2
  )
);
