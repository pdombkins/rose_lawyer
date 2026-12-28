#!/usr/bin/env node
// Competitor scan refresh — 2026-08-28 (scan 24)
// Appends genuinely new vendor feature announcements found by web research,
// ages prior status:"new" entries to "seen", bumps scanCount/lastScan.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REGISTER = path.join(__dirname, "register.json");

const reg = JSON.parse(fs.readFileSync(REGISTER, "utf8"));
const thisScan = (reg.scanCount || 0) + 1;

const NEW_FEATURES = [
  // ---------------- Harvey ----------------
  {
    vendor: "Harvey",
    category: "Platform & models",
    date: "2026-08",
    title:
      "Harvey II — agents inherit matter/project context plus persistent Memory of how each lawyer works",
    description:
      "Announced 18 Aug, Harvey II rebuilds the platform around three things: Memory (learned drafting style, word choice and structure carried across web, Word, Outlook and agents), matter/project Spaces holding documents, tasks, permissions and history, and agents that start with that context already loaded. CPO Anique Drumright frames it as the application layer, not the model, being the moat.",
    mikeAngle:
      "Rose already has the pieces Harvey just bundled — org_context + personal_context injected in runLLMStream, project-scoped chats, and the agent runtime. What Rose does NOT have is preference learning from accepted/reworked output. A cheap version: have partnerReview outcomes and manual tabular edits write back to personal_context.",
    url: "https://www.harvey.ai/blog/introducing-harvey-ii",
  },
  {
    vendor: "Harvey",
    category: "Platform & models",
    date: "2026-08",
    title:
      "Harvey Tenet — first proprietary legal model, post-trained from a Kimi K3 open-weight base",
    description:
      "Harvey post-trained Kimi K3 with Fireworks (GSPO, rank-64 LoRA, ~150 B300 GPUs over 2 months, ~1,750 agentic legal task environments) for long-horizon legal work. It nearly doubles held-out task completion vs base K3 on Harvey's LAB benchmark, takes state-of-the-art on LAB: Contracts and second on LAB, and reward-shapes for token efficiency so cost stays flat as quality rises.",
    mikeAngle:
      "Direct and unusual overlap: Rose ALREADY runs Kimi K3 via the moonshot provider with a self-host path (KIMI_BASE_URL, $0 recorded). Harvey's result is evidence that the open-weight base Rose already supports is a credible frontier-class legal model — and that the gains come from environment design and reward shaping, not model size. Worth reading against Rose's blueprint/partner-review loop, which is the same 'rubric grades the work' structure.",
    url: "https://www.harvey.ai/blog/post-training-update-harvey-tenet",
  },
  {
    vendor: "Harvey",
    category: "Knowledge & playbooks",
    date: "2026-08",
    title: "Memory — saved preferences that persist across every Harvey surface",
    description:
      "Memory is shipped as a named product capability: Harvey retains an individual's preferences and applies them consistently across Assistant, Word, Outlook and agents, extending to client-specific preferences on a given matter and respecting ethical walls.",
    mikeAngle:
      "Rose's equivalent is static text a user types into Account → Features. The gap is capture: nothing writes back what a student actually accepted or reworked. A Week-8/9 teaching angle too — memory that learns a lawyer's style is exactly the CX/EX consistency argument.",
    url: "https://www.harvey.ai/blog/memory-is-here-harvey-personalized",
  },
  {
    vendor: "Harvey",
    category: "Document review & extraction",
    date: "2026-08",
    title:
      "Research: a purpose-trained Review Table model beats frontier baselines at ~1/10th cost per cell",
    description:
      "With Applied Compute, Harvey post-trained GLM-5.2 inside the production Review Table harness on synthetic and public data, with reward shaping for concise well-cited answers. Result: +3.6 points answer quality, +12.1 points citation quality, at roughly one tenth the cost per cell. The model learned to abstain when a question doesn't apply to a document rather than padding citations.",
    mikeAngle:
      "The single most transferable finding for Rose's tabular pipeline. 'Abstain when not applicable' is precisely the C024 pre-flight failure mode Rose already names ('not found' → 'not applicable'). And cost-per-cell is measurable in Rose today — query_costs source 'tabular' — so this is a benchmarkable target, not just an aspiration.",
    url: "https://www.harvey.ai/en-US/blog/training-frontier-review-table-models-with-applied-compute",
  },
  {
    vendor: "Harvey",
    category: "Agents & workflows",
    date: "2026-08",
    title:
      "Agentic Vault Search — attach a whole Vault and let Harvey pick the relevant documents itself",
    description:
      "Released 26 Aug. Instead of hand-selecting files before asking a question, the user attaches an entire Vault and the agent locates the right documents on its own.",
    mikeAngle:
      "Rose currently makes the user attach specific Library documents to a project chat. Given project-scoped RBAC is already enforced in access.ts, an agent-side 'search the whole project' tool is a small addition with a large usability payoff for the six group projects.",
    url: "https://help.harvey.ai/release-notes/agentic-vault-search",
  },
  {
    vendor: "Harvey",
    category: "Document review & extraction",
    date: "2026-08",
    title:
      "Review Table agent actions — ask for bulk edits, auto-grouping or metadata import and the agent makes the change",
    description:
      "Released 19 Aug. The review table itself is now agent-operable: bulk edits, auto-grouping of rows, metadata import and similar structural changes are made by asking, rather than by clicking through the UI.",
    mikeAngle:
      "Rose has tabular_ask (read-only Q&A over a review) and per-cell manual edit. The missing half is letting the agent restructure the table — add/rename columns, regroup rows — which would need those operations behind approval-gated WRITE_TOOLS like the ks_* writes.",
    url: "https://help.harvey.ai/release-notes/review-table-agent-actions",
  },
  {
    vendor: "Harvey",
    category: "Document review & extraction",
    date: "2026-08",
    title: "Cell lock — freeze a finalised review-table answer so a re-run cannot overwrite it",
    description:
      "Released 12 Aug. A locked cell keeps its value even when the whole column is re-run or another user edits the table, protecting completed diligence work from being silently clobbered.",
    mikeAngle:
      "Rose hit exactly this problem from the other direction: C078 added a UI confirm before regenerate-cell overwrites a manual edit, and records superseded_manual_summary. A lock flag is the stronger, cheaper control — and matters more with 36 students on shared teaching content.",
    url: "https://help.harvey.ai/release-notes/cell-lock-in-review-tables",
  },
  {
    vendor: "Harvey",
    category: "Mobile & integrations",
    date: "2026-08",
    title:
      "Agentic Outlook — reason across multiple emails and attachments, draft replies and generate documents in the inbox",
    description:
      "Released 10 Aug. The Outlook add-in now keeps context as the user moves through the inbox, drafts replies grounded in a matter, searches the full inbox for answers, and prioritises which emails need attention.",
    mikeAngle:
      "Not a Rose build (no mail integration, and student email is deliberately minimal after the deny-by-default notification change), but note the direction: the matter, not the thread, is the unit of context. Rose's /workspace shell makes the same bet.",
    url: "https://help.harvey.ai/release-notes/agentic-outlook",
  },
  {
    vendor: "Harvey",
    category: "Drafting",
    date: "2026-08",
    title: "Playbook reviews now run end-to-end in the web app, plus a redline-only review mode",
    description:
      "Two releases (5 and 12 Aug): a contract can be uploaded and returned as an editable redlined document entirely in the browser without the Word add-in, and a new redline-only mode reviews just what changed in a later negotiation round rather than re-reviewing the whole agreement.",
    mikeAngle:
      "Rose has review_against_playbook but no redline artefact and no 'only what changed since last round' mode. Diff-scoped review is the more interesting half — it maps onto the Week-8 negotiation exercises and would cut token spend on repeat runs.",
    url: "https://help.harvey.ai/release-notes/playbook-review-in-web",
  },
  {
    vendor: "Harvey",
    category: "Drafting",
    date: "2026-08",
    title: "Alternate suggestions on Word add-in suggestion cards",
    description:
      "Released 19 Aug. Each suggestion card in the Harvey for Word add-in now offers alternate phrasings side by side so the lawyer can compare options and apply the best fit rather than accepting or rejecting a single take.",
    mikeAngle:
      "Cheap and generalisable: showing two or three candidate clauses instead of one makes the human the chooser rather than the approver. Fits Rose's teaching goal of keeping students in the judgment seat.",
    url: "https://help.harvey.ai/release-notes/alternate-suggestions-in-the-harvey-for-word-add-in",
  },
  {
    vendor: "Harvey",
    category: "Research & citations",
    date: "2026-08",
    title: "Enhanced multi-source queries — attach up to five knowledge sources in one question",
    description:
      "Released 19 Aug, alongside 20+ further jurisdictional data sources. A single query can now be grounded against as many as five knowledge sources at once.",
    mikeAngle:
      "Rose's source set is deliberately narrow (Jade when approved, else an AustLII search link the human opens). The transferable part is UI: naming every source a given answer was grounded in, which the Deep-verify report does only after the fact.",
    url: "https://help.harvey.ai/release-notes/enhanced-multi-source-queries",
  },
  {
    vendor: "Harvey",
    category: "Voice & multimodal",
    date: "2026-08",
    title:
      "Mobile audio transcriptions — record a client call, get speaker-labelled transcripts into Vault",
    description:
      "Released 12 Aug. Long-form conversations recorded in the Harvey mobile app come back as speaker-labelled transcripts stored in Vault, where they can be queried, summarised, cited and analysed alongside the rest of the matter.",
    mikeAngle:
      "The interesting bit is not transcription, it's that the transcript becomes a citable matter document. Rose's Library/KB pipeline could ingest a transcript the same way it ingests a PDF — no new architecture, one new extractor.",
    url: "https://help.harvey.ai/release-notes/mobile-audio-transcriptions",
  },
  {
    vendor: "Harvey",
    category: "Enablement & other",
    date: "2026-08",
    title: "Harvey Academy adds certifications and badges",
    description:
      "Released 17 Aug. Self-paced certification tracks and badges let users build and evidence demonstrable competence with the platform.",
    mikeAngle:
      "Directly relevant to a teaching deployment: a certification track is assessable evidence of capability. LAWS3850/LAWS8198 could use per-week competency badges tied to completed agent runs — the data (agent_runs, query_costs, cohort) is already in Supabase.",
    url: "https://help.harvey.ai/release-notes/new-certifications-and-badges-in-harvey-academy",
  },

  // ---------------- Legora ----------------
  {
    vendor: "Legora",
    category: "Knowledge & playbooks",
    date: "2026-08",
    title:
      "Deepened NetDocuments partnership brings governed institutional knowledge into agentic work",
    description:
      "Announced 26 Aug. Legora extends its NetDocuments integration so a firm's governed DMS content — with its permissions intact — is available to Legora agents as institutional knowledge rather than as ad-hoc uploads.",
    mikeAngle:
      "Same shape as Rose's Library → project link → RBAC path, but sourced from the firm's system of record. The recurring lesson across three vendors this month: permissions must travel with the document, which is what project_members + ensureDocAccess already enforce.",
    url: "https://legora.com/newsroom/legora-deepens-its-netdocuments-partnership-to-bring-governed-institutional-knowledge-into-agentic-legal-work",
  },
  {
    vendor: "Legora",
    category: "Platform & models",
    date: "2026-08",
    title: "Legora joins Google Cloud's Gemini Enterprise for Legal launch as a legal AI partner",
    description:
      "Announced 25 Aug. Legora is a named partner in Google Cloud's Gemini Enterprise for Legal launch, placing its agentic legal capability inside Google's enterprise AI surface.",
    mikeAngle:
      "Note the pattern rather than the partnership: Legora, Eudia and others all launched on Gemini Enterprise the same day. Rose runs Gemini already (gemini-3.5-flash defaults after the preview-quota incident); the strategic question is distribution surface, which is not a research-project concern.",
    url: "https://legora.com/newsroom/legora-joins-google-cloud’s-gemini-enterprise-for-legal-launch-as-a-legal-ai-partner",
  },
  {
    vendor: "Legora",
    category: "Analytics & admin",
    date: "2026-08",
    title: "Intapp integration delivers governed AI plus AI-driven time capture for lawyers",
    description:
      "Announced 25 Aug. The Legora–Intapp integration pairs governance (walls, policy) with automatic time capture, turning work done inside the AI platform into billable narrative.",
    mikeAngle:
      "This is the K&S Week-8 thesis shipped as product: contemporaneous time capture from work actually done, not reconstructed later. Rose's ks_record_time_entry already stamps performed_by (real student) separately from user_id (persona). The missing piece is automatic capture from an agent run, which would be a genuinely novel teaching artefact.",
    url: "https://legora.com/newsroom/legora-and-intapp-integrate-to-deliver-governed-ai-and-ai-driven-time-capture-for-lawyers",
  },
  {
    vendor: "Legora",
    category: "Drafting",
    date: "2026-08",
    title: "Avvoka integration puts document automation first drafts inside Legora",
    description:
      "Announced 24 Aug. Avvoka's template-driven automation generates the first draft directly inside Legora's agentic OS, so structured document assembly and AI drafting sit in one place.",
    mikeAngle:
      "Deterministic template assembly + generative refinement is the pairing Litera also argues for. Rose's nearest equivalent is clauses + playbooks; a 'assemble from clause templates, then refine' workflow would be a defensible middle path for teaching.",
    url: "https://legora.com/newsroom/legora-and-avvoka-integrate-to-deliver-every-first-draft-inside-the-agentic-operating-system-for-legal-work",
  },
  {
    vendor: "Legora",
    category: "Mobile & integrations",
    date: "2026-08",
    title: "DeepJudge and Legora build a bidirectional integration for institutional intelligence",
    description:
      "Announced 18 Aug. Following DeepJudge's Agent Handoff Protocol work with Harvey and Thomson Reuters, Legora and DeepJudge connect in both directions so knowledge search and collaborative legal work pass context between products.",
    mikeAngle:
      "Three of the ten tracked vendors are now on DeepJudge's handoff protocol (see C140, C141). If it becomes the de facto standard for passing a user plus their context between legal AI products, Rose's MCP server at /mcp-server is the natural place to speak it.",
    url: "https://legora.com/newsroom/deepjudge-and-legora-partner-on-a-bidirectional-integration-to-bring-institutional-intelligence-to-collaborative-legal-work",
  },
  {
    vendor: "Legora",
    category: "Mobile & integrations",
    date: "2026-08",
    title: "Box integration connects agentic legal AI to enterprise content",
    description:
      "Announced 13 Aug. Mutual customers can apply documents stored in Box directly to their work in Legora, bringing legal-grade agentic AI to content already governed in the enterprise content layer.",
    mikeAngle:
      "Same governed-source pattern as the NetDocuments item. Not a Rose build — R2 plus the Library is the equivalent — but it confirms that 'bring your own DMS' is now table stakes rather than differentiation.",
    url: "https://legora.com/newsroom/legora-collaborates-with-box-to-connect-agentic-legal-ai-with-the-intelligent-enterprise-content-layer",
  },

  // ---------------- CoCounsel ----------------
  {
    vendor: "CoCounsel",
    category: "Platform & models",
    date: "2026-08",
    title:
      "Thomson Reuters launches 'Thomson', its own domain-specific LLM, first powering CoCounsel tabular analysis",
    description:
      "Announced 24 Aug. Thomson is TR's proprietary legal LLM, built in-house and initially deployed behind the tabular analysis feature in CoCounsel Legal rather than as a general-purpose replacement for third-party models.",
    mikeAngle:
      "Second vendor this month to ship a proprietary legal model, and both chose to deploy it on a narrow, high-volume task first (TR: tabular; Harvey: review tables). The read for Rose is that tabular extraction — not chat — is where a specialised cheap model pays for itself, and Rose meters that spend already (query_costs source 'tabular').",
    url: "https://www.law.com/legaltechnews/2026/08/24/thomson-reuters-launches-proprietary-llm-thomson-updates-cocounsel/",
  },
  {
    vendor: "CoCounsel",
    category: "Drafting",
    date: "2026-08",
    title:
      "Westlaw Brief Builder — research and issue analysis through to first-draft brief in one workflow",
    description:
      "Shipped with the 20 Aug general availability of next-generation CoCounsel Legal. Brief Builder carries litigators from legal research and issue analysis to a first-draft brief inside a single AI workflow grounded in Westlaw and Practical Law.",
    mikeAngle:
      "The structural claim — research and drafting as one continuous workflow rather than two tools — is what Rose's blueprint/DAG executor is for. Rose cannot ground in Westlaw; the AU analogue is a Jade-or-human-validated research step feeding a drafting step, with the verification report attached.",
    url: "https://www.thomsonreuters.com/en/press-releases/2026/august/thomson-reuters-launches-next-generation-of-cocounsel-legal-the-ai-ecosystem-built-for-legal-professionals",
  },
  {
    vendor: "CoCounsel",
    category: "Mobile & integrations",
    date: "2026-08",
    title: "Expanded CoCounsel Legal MCP with Claude, returning cited traceable work product",
    description:
      "Launched August alongside the GA release. The expanded MCP connector lets legal professionals reach CoCounsel Legal from inside Claude and get back cited, traceable work product grounded in Westlaw, Practical Law and the organisation's own knowledge.",
    mikeAngle:
      "Rose already exposes /mcp-server (Streamable-HTTP JSON-RPC, PAT-authenticated) with search_knowledge, review_against_playbook, verify_assertions and the gated Jade tools. TR's move validates that design; the gap is that Rose's MCP tools return text, not citation-carrying structured work product.",
    url: "https://www.prnewswire.com/news-releases/thomson-reuters-launches-next-generation-of-cocounsel-legal-the-ai-ecosystem-built-for-legal-professionals-302855801.html",
  },

  // ---------------- Hebbia ----------------
  {
    vendor: "Hebbia",
    category: "Document review & extraction",
    date: "2026-08",
    title: "Matrix 2.0 — major upgrade to Hebbia's flagship grid analysis product",
    description:
      "Released 26 Aug. Matrix 2.0 is a substantial rebuild of the row-per-document, column-per-question grid that Hebbia pioneered and that the whole category (including Rose's Tabular Review) borrowed.",
    mikeAngle:
      "Worth reading closely before any further Rose tabular work — Matrix is the origin of the pattern, so its second generation is the clearest signal of where typed columns, provenance and cell-level trust are heading. Rose already has typed columns (C015), reference documents (C031) and manual-edit provenance (C032).",
    url: "https://www.hebbia.com/blog/introducing-matrix-2-0",
  },

  // ---------------- Eudia ----------------
  {
    vendor: "Eudia",
    category: "Platform & models",
    date: "2026-08",
    title: "Eudia is a launch partner on Google Cloud's Gemini Enterprise for Legal",
    description:
      "Announced 25 Aug. Eudia's Expert Digital Twins and enterprise legal workflows are available through Google Cloud's Gemini Enterprise for Legal from launch.",
    mikeAngle:
      "Second tracked vendor on the same launch (see the Legora entry). Distribution play rather than capability — no Rose implication beyond confirming Gemini as a serious enterprise legal substrate, which Rose already runs on.",
    url: "https://www.eudia.com/news/eudia-accelerates-enterprise-ai-transformation-with-google-cloud-gemini-enterprise-for-legal",
  },

  // ---------------- Litera ----------------
  {
    vendor: "Litera",
    category: "Drafting",
    date: "2026-08",
    title:
      "Contract drafting and negotiation joined in one workflow — new Lito workflows in Word plus Litera for Windows",
    description:
      "Announced 18 Aug. New Lito workflows span sourcing firm-approved precedent, building the first draft, comparing versions, understanding risk and proposing response language, delivered through Microsoft Word and a new Litera for Windows desktop experience.",
    mikeAngle:
      "Precedent → draft → compare → risk → response is a five-step blueprint, and Rose's workflow blueprint already models exactly that shape (objective, depends_on, quality_criteria, silent_failure per step). This is a good candidate to reconstruct as a Rose workflow for teaching, using the clause library as the precedent source.",
    url: "https://www.lawnext.com/2026/08/litera-connects-contract-drafting-and-negotiation-in-one-trusted-legal-ai-workflow.html",
  },
];

// --- age prior "new" entries ---
let aged = 0;
for (const f of reg.features) {
  if (f.status === "new" && (f.firstSeenScan ?? 0) < thisScan) {
    f.status = "seen";
    aged++;
  }
}

// --- append new features, skipping any URL already seen ---
const seen = new Set(reg.seenUrls || []);
const existingUrls = new Set(reg.features.map((f) => f.url).filter(Boolean));
const added = [];
const skipped = [];

for (const nf of NEW_FEATURES) {
  if (seen.has(nf.url) || existingUrls.has(nf.url)) {
    skipped.push(nf.url);
    continue;
  }
  const id = "C" + String(reg.nextId).padStart(3, "0");
  reg.nextId += 1;
  const entry = { id, ...nf, status: "new", firstSeenScan: thisScan };
  reg.features.push(entry);
  seen.add(nf.url);
  existingUrls.add(nf.url);
  added.push(entry);
}

// --- dedupe any leftover "Needs triage" placeholders by url ---
const byUrl = new Map();
const before = reg.features.length;
reg.features = reg.features.filter((f) => {
  const isTriage = /Needs triage/i.test(f.title || "");
  if (!isTriage) {
    byUrl.set(f.url, f);
    return true;
  }
  if (byUrl.has(f.url)) return false; // properly categorised entry exists
  byUrl.set(f.url, f);
  return true;
});
const dedupedTriage = before - reg.features.length;

reg.seenUrls = Array.from(seen).sort();
reg.scanCount = thisScan;
reg.lastScan = new Date().toISOString();

fs.writeFileSync(REGISTER, JSON.stringify(reg, null, 2) + "\n");

console.log(`scan ${thisScan}`);
console.log(`aged new→seen: ${aged}`);
console.log(`added: ${added.length}`);
for (const a of added) console.log(`  ${a.id}  ${a.vendor.padEnd(12)} ${a.category.padEnd(30)} ${a.title.slice(0, 70)}`);
console.log(`skipped (already seen): ${skipped.length}`);
for (const s of skipped) console.log(`  ${s}`);
console.log(`triage placeholders removed: ${dedupedTriage}`);
console.log(`total features: ${reg.features.length}  nextId: ${reg.nextId}  seenUrls: ${reg.seenUrls.length}`);
