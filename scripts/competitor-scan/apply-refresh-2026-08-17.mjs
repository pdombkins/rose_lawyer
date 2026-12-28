// One-shot register update for the 2026-08-17 competitor-scan refresh.
// Adds confirmed new vendor feature announcements, ages prior "new" entries to
// "seen", and bumps scanCount / lastScan. Safe to delete after running.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const registerPath = join(here, "register.json");
const reg = JSON.parse(readFileSync(registerPath, "utf8"));

const scan = reg.scanCount + 1;

const additions = [
  {
    vendor: "Harvey",
    category: "Research & citations",
    title: "Ground answers extended to seven more jurisdictions, plus 40+ new jurisdictional data sources",
    description:
      "The August Brief adds Ground answers in local authority for Germany, South Africa, the UK, France, Poland, Brazil and Vietnam, and expands Harvey's global legal knowledge network with 40+ new jurisdiction-specific data sources for more precise citations.",
    mikeAngle:
      "Harvey's moat is licensed per-jurisdiction corpora. Mike cannot match that in AU (no automated AustLII, Jade gated on BarNet permission) — the transferable idea is making the jurisdiction and source-set explicit in the answer, which the Deep-verify report already half does.",
    date: "2026-08",
    url: "https://www.harvey.ai/blog/the-brief-august-2026",
  },
  {
    vendor: "Harvey",
    category: "Enablement & other",
    title: "Platform interface localised to Spanish (Spain and Mexico)",
    description:
      "Harvey's UI is now available in Spanish for both Spain and Mexico across the whole platform, not just answer output.",
    mikeAngle:
      "Low relevance for an AU/NZ teaching build, but a reminder that locale is a product surface: Mike hard-codes en-AU date and currency formatting in confirmations and cost badges.",
    date: "2026-08",
    url: "https://www.harvey.ai/blog/the-brief-august-2026",
  },
  {
    vendor: "Harvey",
    category: "Mobile & integrations",
    title: "Harvey implements DeepJudge's Agent Handoff Protocol (beta this month)",
    description:
      "DeepJudge published AHP, an open protocol for passing a user and their working context — source materials, conversation history, prior analysis — between AI products. Harvey announced an integration implementing AHP entering beta in August; a lawyer can move a research thread from DeepJudge into Harvey without re-uploading or re-prompting.",
    mikeAngle:
      "Directly relevant to Mike's MCP server (C007): AHP is the inverse direction — exporting a run's context out. Mike's agent runs already persist plan, steps, sources touched and reviews, which is most of what a handoff payload needs.",
    date: "2026-08",
    url: "https://www.deepjudge.ai/news/deepjudge-introduces-agent-handoff-protocol-with-harvey-and-thomson-reuters-among-first-to-adopt",
  },
  {
    vendor: "CoCounsel",
    category: "Mobile & integrations",
    title: "Thomson Reuters signs on to the Agent Handoff Protocol alongside Harvey",
    description:
      "TR is supporting DeepJudge's open Agent Handoff Protocol, with implementation details and timing to follow. Two of the largest legal-AI vendors backing a cross-platform context-passing standard is the notable part, not the protocol itself.",
    mikeAngle:
      "Worth watching rather than building: if AHP settles, an inbound/outbound adapter on Mike's existing PAT-authenticated /mcp-server would be a small addition and a good teaching example of interoperability standards forming in real time.",
    date: "2026-08",
    url: "https://www.lawnext.com/2026/08/deepjudge-releases-an-open-protocol-for-passing-users-and-their-context-between-ai-products-with-harvey-and-thomson-reuters-on-board.html",
  },
  {
    vendor: "CoCounsel",
    category: "Agents & workflows",
    title: "Next-generation CoCounsel Legal reaches full general availability, with Australia in the rollout queue",
    description:
      "TR has said full GA of the rebuilt, fully agentic CoCounsel Legal is planned for August 2026 in the US, followed by Canada, the UK and Australia. The product describes a matter in plain language, plans research or drafting steps, retrieves from Westlaw, Practical Law and the firm's own precedents, and drafts with citations.",
    mikeAngle:
      "The closest commercial analogue to Mike's blueprint → plan → executor → partner-review chain, and it lands in AU. Worth comparing its plan transparency against Mike's Process report in class.",
    date: "2026-08",
    url: "https://www.thomsonreuters.com/en-us/posts/innovation/cocounsel-legal-reimagined/",
  },
  {
    vendor: "Neota Logic",
    category: "Analytics & admin",
    title: "Bring-your-own-LLM governance: every model call logged, rule-checked and routed for human sign-off",
    description:
      "Neota rolled out an AI orchestration capability letting legal teams bring their own choice of LLM into governed workflows. Every call to a model is logged, checked against the team's own rules, and routed for human approval — pitched as moving at the speed of AI without losing defensibility.",
    mikeAngle:
      "Almost exactly Mike's existing architecture (MODEL_REGISTRY + student_allowed_models, query_costs, recordAudit, WRITE_TOOLS approval gate) described as a product. The gap is a rules layer between allow-list and approval gate — policy per tool or per matter, not just per role.",
    date: "2026-08",
    url: "https://www.artificiallawyer.com/2026/08/13/neota-rolls-out-new-ai-governance-strategy/",
  },
  {
    vendor: "Litera",
    category: "Drafting",
    title: "Next evolution of Litera Draft in Litera One — cloud Create-Content, Foundation Insights and a Precedent workflow (beta)",
    description:
      "Announced 31 July as the next phase of Litera's 'Road to ILTACON': four additions to Litera One (the M365-integrated platform), including a cloud version of Create-Content, Foundation Insights, and a new Precedent workflow in Litera One for Word that turns firm knowledge into reusable, improvable content.",
    mikeAngle:
      "Precedent-as-workflow is what Mike's draft_from_precedent agent run kind already does; the Litera framing puts knowledge capture and drafting in one loop, which is the missing half — Mike's save_clause is manual and its Library never learns from completed drafts.",
    date: "2026-07",
    url: "https://www.litera.com/newslinks/litera-accelerates-legal-workflows-with-next-evolution-of-litera-draft-in-litera-one",
  },
  {
    vendor: "Hebbia",
    category: "Mobile & integrations",
    title: "Snowflake AI Data Cloud integration brings structured enterprise data alongside documents",
    description:
      "Hebbia integrated with Snowflake so structured institutional data (covenant ratios, portfolio financials, positions and risk metrics) can be analysed in the same environment as credit agreements, IC memos, filings and internal notes.",
    mikeAngle:
      "The pattern — reason across structured records and documents together — is what Mike's ks_* tools do for K&S (time ledger + matter documents in one turn). Hebbia validates it as a product direction rather than a teaching device.",
    date: "2026-07",
    url: "https://www.hebbia.com/newsroom/hebbia-integrates-with-snowflake-ai-data-cloud/",
  },
];

// 1. Age anything flagged "new" in an earlier scan.
let aged = 0;
for (const f of reg.features) {
  if (f.status === "new" && (f.firstSeenScan ?? 0) < scan) {
    f.status = "seen";
    aged += 1;
  }
}

// 2. Append genuinely new features (dedupe on url + title).
const seenUrls = new Set(reg.seenUrls);
const existingTitles = new Set(reg.features.map((f) => f.title.toLowerCase()));
const added = [];
for (const a of additions) {
  if (existingTitles.has(a.title.toLowerCase())) {
    console.log("SKIP (title exists):", a.title);
    continue;
  }
  const id = `C${String(reg.nextId).padStart(3, "0")}`;
  reg.nextId += 1;
  reg.features.push({
    id,
    vendor: a.vendor,
    category: a.category,
    date: a.date,
    title: a.title,
    description: a.description,
    mikeAngle: a.mikeAngle,
    url: a.url,
    status: "new",
    firstSeenScan: scan,
  });
  if (!seenUrls.has(a.url)) {
    reg.seenUrls.push(a.url);
    seenUrls.add(a.url);
  }
  added.push(`${id}  ${a.vendor}  ${a.title}`);
}

// 3. Drop any leftover "Needs triage" stubs whose url we have now categorised.
const before = reg.features.length;
const properUrls = new Set(added.map((_, i) => additions[i].url));
reg.features = reg.features.filter(
  (f) => !(/needs triage/i.test(f.title) && properUrls.has(f.url)),
);
const removed = before - reg.features.length;

reg.seenUrls.sort();
reg.scanCount = scan;
reg.lastScan = new Date().toISOString();

writeFileSync(registerPath, JSON.stringify(reg, null, 2) + "\n");

console.log("scan:", scan);
console.log("aged new -> seen:", aged);
console.log("removed triage stubs:", removed);
console.log("added:\n" + added.join("\n"));
console.log("features:", reg.features.length, "nextId:", reg.nextId);
