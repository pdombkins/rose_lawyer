import { sseKeepalive } from "./lib/sseKeepalive";
import { mailRouter } from "./routes/mail";
import { deliverDue } from "./lib/sim/engine";
import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { chatRouter } from "./routes/chat";
import { projectsRouter } from "./routes/projects";
import { projectChatRouter } from "./routes/projectChat";
import { documentsRouter } from "./routes/documents";
import { libraryRouter } from "./routes/library";
import { tabularRouter } from "./routes/tabular";
import { workflowsRouter } from "./routes/workflows";
import { userRouter } from "./routes/user";
import { downloadsRouter } from "./routes/downloads";
import { caseLawRouter } from "./routes/caseLaw";
import { jadeRouter } from "./routes/jade";
import { playbooksRouter } from "./routes/playbooks";
import { adminRouter } from "./routes/admin";
import { notificationsRouter } from "./routes/notifications";
import { agentsRouter } from "./routes/agents";
import { clausesRouter } from "./routes/clauses";
import { verifyRouter } from "./routes/verify";
import { regwatchRouter } from "./routes/regwatch";
import { listsRouter } from "./routes/lists";
import { mcpServerRouter } from "./routes/mcpServer";
import { patsRouter } from "./routes/pats";
import { groupsRouter } from "./routes/groups";
import { ksRouter } from "./routes/ks";
import { scorecardRouter } from "./routes/scorecard";
import { runRegwatchScan } from "./lib/regwatch/scan";
import { checkBudgetsAndNotify } from "./lib/usage";
import { allowedOrigins } from "./lib/urls";
import { checkDeadlinesAndNotify } from "./lib/lists";
import { notifyUpcomingKsTasks } from "./lib/ksDeadlines";
import { recoverOrphanedRuns } from "./lib/agents/executor";
import { conversionIsolation } from "./lib/convert";
import { sweepUnusedStudentCredentials } from "./lib/credentialSweep";

const app = express();
const PORT = process.env.PORT ?? 3001;
const isProduction = process.env.NODE_ENV === "production";

function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function minutes(value: number): number {
  return value * 60 * 1000;
}

function hours(value: number): number {
  return minutes(value * 60);
}

function makeLimiter(options: {
  windowMs: number;
  max: number;
  message?: string;
}) {
  return rateLimit({
    windowMs: options.windowMs,
    max: options.max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.method === "OPTIONS",
    message: {
      detail:
        options.message ?? "Too many requests. Please try again later.",
    },
  });
}

const generalLimiter = makeLimiter({
  windowMs: minutes(envInt("RATE_LIMIT_GENERAL_WINDOW_MINUTES", 15)),
  max: envInt("RATE_LIMIT_GENERAL_MAX", 300),
});

const chatLimiter = makeLimiter({
  windowMs: minutes(envInt("RATE_LIMIT_CHAT_WINDOW_MINUTES", 15)),
  max: envInt("RATE_LIMIT_CHAT_MAX", 30),
  message: "Too many chat requests. Please try again later.",
});

const chatCreateLimiter = makeLimiter({
  windowMs: minutes(envInt("RATE_LIMIT_CHAT_CREATE_WINDOW_MINUTES", 15)),
  max: envInt("RATE_LIMIT_CHAT_CREATE_MAX", 60),
});

const uploadLimiter = makeLimiter({
  windowMs: hours(envInt("RATE_LIMIT_UPLOAD_WINDOW_HOURS", 1)),
  max: envInt("RATE_LIMIT_UPLOAD_MAX", 50),
  message: "Too many upload requests. Please try again later.",
});

const exportLimiter = makeLimiter({
  windowMs: hours(envInt("RATE_LIMIT_EXPORT_WINDOW_HOURS", 1)),
  max: envInt("RATE_LIMIT_EXPORT_MAX", 10),
  message: "Too many export requests. Please try again later.",
});

const dataDeleteLimiter = makeLimiter({
  windowMs: hours(envInt("RATE_LIMIT_DATA_DELETE_WINDOW_HOURS", 1)),
  max: envInt("RATE_LIMIT_DATA_DELETE_MAX", 20),
  message: "Too many data deletion requests. Please try again later.",
});

// GHSA-g683-x4qq-r6x6 (Mike OSS): a global express.json() with the default
// `inflate: true` decompresses gzip/deflate/br bodies up to the limit and
// parses them BEFORE any route runs requireAuth — a 47 KB request becomes a
// 48 MB parse that blocks the event loop. Two changes close it:
//   1. inflate: false — browsers never compress request bodies, so a
//      compressed body is refused (415) instead of expanded;
//   2. a request with no bearer token gets a 100 KB ceiling, not 50 MB.
//      Authenticated callers (browser sessions and MCP PATs both send
//      `Authorization: Bearer …`) keep the large limit for chat, exports
//      and tabular payloads. A forged header still only buys the attacker
//      an uncompressed parse they must upload byte for byte.
const JSON_LIMIT_AUTHENTICATED = "50mb";
const JSON_LIMIT_ANONYMOUS = "100kb";

function jsonLimitFor(req: express.Request): string {
  const auth = req.headers.authorization ?? "";
  return /^Bearer\s+\S{20,}/.test(auth)
    ? JSON_LIMIT_AUTHENTICATED
    : JSON_LIMIT_ANONYMOUS;
}

app.disable("x-powered-by");
app.set("trust proxy", envInt("TRUST_PROXY_HOPS", 1));

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        baseUri: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    hsts: isProduction
      ? {
          maxAge: 15552000,
          includeSubDomains: true,
        }
      : false,
    referrerPolicy: { policy: "no-referrer" },
  }),
);

// Requests with no Origin header (curl, server-to-server, same-origin) are
// allowed through; browser origins must be in FRONTEND_URL (see lib/urls.ts,
// which supports a comma-separated list for multi-domain deploys).
app.use(
  cors({
    origin(origin, callback) {
      const allowed = allowedOrigins();
      if (!origin || allowed.includes(origin.replace(/\/+$/, ""))) {
        return callback(null, true);
      }
      return callback(new Error(`Origin not allowed by CORS: ${origin}`));
    },
    credentials: true,
  }),
);

app.use(generalLimiter);

app.post("/chat", chatLimiter);
app.post("/projects/:projectId/chat", chatLimiter);
app.post("/tabular-review/:reviewId/chat", chatLimiter);
app.post("/tabular-review/:reviewId/generate", chatLimiter);
app.post("/chat/create", chatCreateLimiter);
app.post("/chat/:chatId/generate-title", chatCreateLimiter);
app.post("/single-documents", uploadLimiter);
app.post("/library/:kind/documents", uploadLimiter);
app.post("/single-documents/:documentId/versions", uploadLimiter);
app.put(
  "/single-documents/:documentId/versions/:versionId/file",
  uploadLimiter,
);
app.post("/projects/:projectId/documents", uploadLimiter);
app.get("/user/export", exportLimiter);
app.get("/user/chats/export", exportLimiter);
app.get("/user/tabular-reviews/export", exportLimiter);
app.delete("/user/account", dataDeleteLimiter);
app.delete("/user/chats", dataDeleteLimiter);
app.delete("/user/projects", dataDeleteLimiter);
app.delete("/user/tabular-reviews", dataDeleteLimiter);

const jsonParsers: Record<string, express.RequestHandler> = {
  [JSON_LIMIT_AUTHENTICATED]: express.json({ limit: JSON_LIMIT_AUTHENTICATED, inflate: false }),
  [JSON_LIMIT_ANONYMOUS]: express.json({ limit: JSON_LIMIT_ANONYMOUS, inflate: false }),
};
app.use((req, res, next) => jsonParsers[jsonLimitFor(req)](req, res, next));

// Keep-alive for SSE streams behind Cloudflare (api.rose.lawyer).
app.use(sseKeepalive);
app.use("/chat", chatRouter);
app.use("/projects", projectsRouter);
app.use("/projects/:projectId/chat", projectChatRouter);
app.use("/projects/:projectId/list", listsRouter);
app.use("/single-documents", documentsRouter);
app.use("/library", libraryRouter);
app.use("/tabular-review", tabularRouter);
app.use("/workflows", workflowsRouter);
app.use("/user", userRouter);
app.use("/users", userRouter);
app.use("/download", downloadsRouter);
app.use("/case-law", caseLawRouter);
app.use("/jade", jadeRouter);
app.use("/playbooks", playbooksRouter);
app.use("/admin", adminRouter);
app.use("/notifications", notificationsRouter);
app.use("/agents", agentsRouter);
app.use("/clauses", clausesRouter);
app.use("/verify", verifyRouter);
app.use("/regwatch", regwatchRouter);
app.use("/mail", mailRouter);
app.use("/mcp-server", mcpServerRouter);
app.use("/pats", patsRouter);
app.use("/groups", groupsRouter);
// Kendry & Slate server-side operations (see routes/ks.ts).
app.use("/ks", ksRouter);
app.use("/scorecard", scorecardRouter);

app.get("/health", (_req, res) => res.json({ ok: true }));

/**
 * /version — what is actually deployed right now.
 *
 * WHY THIS EXISTS
 * On 2 Aug we could not tell from outside whether a backend change had reached
 * production. `/health` says the process is up, not what code it is running,
 * so confirming a deploy meant guessing from behaviour or waiting. Worse, the
 * frontend had twice been deployed WITHOUT its Worker script, and the only tell
 * was a 404 on a page that should render.
 *
 * Railway injects RAILWAY_GIT_COMMIT_SHA at build time. Reporting it makes
 * "is this deployed?" a five-second question with a definite answer.
 *
 * Unauthenticated on purpose: it exposes a commit SHA and a start time, which
 * are not secrets, and a check you have to authenticate for is a check nobody
 * runs. Deliberately does NOT report env vars, versions of dependencies, or
 * anything about the database.
 */
const STARTED_AT = new Date().toISOString();
app.get("/version", (_req, res) =>
  res.json({
    commit:
      process.env.RAILWAY_GIT_COMMIT_SHA ??
      process.env.GIT_COMMIT_SHA ??
      "unknown",
    branch: process.env.RAILWAY_GIT_BRANCH ?? null,
    deployed_at: process.env.RAILWAY_DEPLOYMENT_CREATED_AT ?? null,
    started_at: STARTED_AT,
    conversion: conversionIsolation(),
  }),
);

app.listen(PORT, () => {
  console.log(`Rose backend running on port ${PORT}`);
});

// P1 — resume agent runs orphaned by a restart (completed steps preserved).
setTimeout(
  () =>
    void recoverOrphanedRuns()
      .then((n) => {
        if (n > 0) console.log(`[agents] resumed ${n} orphaned run(s)`);
      })
      .catch(() => {}),
  10_000,
);

// C018 — regulatory feed scan: shortly after boot, then 6-hourly.
if (process.env.REGWATCH_DISABLED !== "1") {
  setTimeout(() => void runRegwatchScan().catch(() => {}), 60_000);
  setInterval(() => void runRegwatchScan().catch(() => {}), 6 * 60 * 60 * 1000);
  // Simulated email (28 Dec 2026): deliver queued case-study emails.
  setInterval(() => void deliverDue().catch((err) => console.error("[sim] delivery failed", err)), 60_000);
}

// C077 — soft-budget sweep: shortly after boot, then daily. Warnings only
// (notification at 80%+ of a user's monthly budget); never blocks anything.
if (process.env.BUDGET_ALERTS_DISABLED !== "1") {
  setTimeout(() => void checkBudgetsAndNotify().catch(() => {}), 120_000);
  setInterval(
    () => void checkBudgetsAndNotify().catch(() => {}),
    24 * 60 * 60 * 1000,
  );
}

// M01 — students' stored keys/tokens unused for 30 days are removed (warning
// at day 23); instructors' (is_admin) never are. Daily, shortly after boot.
if (process.env.CREDENTIAL_SWEEP_DISABLED !== "1") {
  setTimeout(() => void sweepUnusedStudentCredentials().catch(() => {}), 240_000);
  setInterval(
    () => void sweepUnusedStudentCredentials().catch(() => {}),
    24 * 60 * 60 * 1000,
  );
}

// K&S task deadlines → Rose bell: one digest per matter member per day for
// tasks due in the next 72h (not overdue ones — see lib/ksDeadlines.ts).
if (process.env.KS_REMINDERS_DISABLED !== "1") {
  setTimeout(() => void notifyUpcomingKsTasks().catch(() => {}), 200_000);
  setInterval(
    () => void notifyUpcomingKsTasks().catch(() => {}),
    6 * 60 * 60 * 1000,
  );
}

// C076 — list deadline reminders: shortly after boot, then daily. Notifies
// assignees of open tasks/deadlines due within 72h (or overdue).
if (process.env.LISTS_REMINDERS_DISABLED !== "1") {
  setTimeout(() => void checkDeadlinesAndNotify().catch(() => {}), 180_000);
  setInterval(
    () => void checkDeadlinesAndNotify().catch(() => {}),
    24 * 60 * 60 * 1000,
  );
}
