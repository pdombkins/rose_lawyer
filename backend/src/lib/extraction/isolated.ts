/**
 * Run a document parse in a worker thread with a heap ceiling, a deadline
 * and admission control (M03; Mike OSS GHSA-9ghw-q3c6-fr6h class).
 *
 *   - assertSafeOfficePackage() refuses implausible ZIPs before any parse;
 *   - each job gets its own worker (`resourceLimits.maxOldGenerationSizeMb`),
 *     terminated at EXTRACTION_TIMEOUT_MS (default 60 s);
 *   - at most EXTRACTION_CONCURRENCY (default 2) workers run at once; others
 *     wait up to 30 s, then fail with a "busy" error rather than pile up.
 *
 * Workers inherit process.execArgv, so under `tsx src/index.ts` (Rose's
 * start command) the worker loads this TypeScript directly. If a worker
 * cannot be started at all, the parse falls back to in-process (logged),
 * still behind the guards and the character cap.
 */

import path from "node:path";
import { Worker } from "node:worker_threads";
import { ExtractionRefused, assertSafeOfficePackage, truncateChars } from "./guards";
import type { PdfPagesResult } from "./pdf";

export type ExtractionJob =
  | { op: "markdown"; bytes: Uint8Array; fileType: string }
  | { op: "pdfPages" | "docxBody" | "docxRaw" | "xlsx" | "pptx"; bytes: Uint8Array; fileType?: string };

type Result<J extends ExtractionJob["op"]> = J extends "pdfPages" ? PdfPagesResult : string;

const TIMEOUT_MS = Number(process.env.EXTRACTION_TIMEOUT_MS) > 0 ? Number(process.env.EXTRACTION_TIMEOUT_MS) : 60_000;
const CONCURRENCY = Number(process.env.EXTRACTION_CONCURRENCY) > 0 ? Number(process.env.EXTRACTION_CONCURRENCY) : 2;
const HEAP_MB = Number(process.env.EXTRACTION_HEAP_MB) > 0 ? Number(process.env.EXTRACTION_HEAP_MB) : 512;
const QUEUE_WAIT_MS = 30_000;

let running = 0;
const waiting: (() => void)[] = [];

async function acquire(): Promise<void> {
  if (running < CONCURRENCY) {
    running++;
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      const i = waiting.indexOf(go);
      if (i >= 0) waiting.splice(i, 1);
      reject(new Error("Document reader is busy; please try again shortly."));
    }, QUEUE_WAIT_MS);
    const go = () => {
      clearTimeout(timer);
      running++;
      resolve();
    };
    waiting.push(go);
  });
}

function release() {
  running--;
  const next = waiting.shift();
  if (next) next();
}

// Run from TypeScript sources (tsx): start through worker-entry.mjs, which
// registers tsx inside the worker itself. A compiled build uses worker.js.
const WORKER_FILE =
  path.extname(__filename) === ".js"
    ? path.join(__dirname, "worker.js")
    : path.join(__dirname, "worker-entry.mjs");
let workersUnavailable = false;

async function runInWorker(job: ExtractionJob): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let settled = false;
    let worker: Worker;
    try {
      worker = new Worker(WORKER_FILE, {
        workerData: job,
        resourceLimits: { maxOldGenerationSizeMb: HEAP_MB, maxYoungGenerationSizeMb: 64 },
      });
    } catch (e) {
      reject(Object.assign(new Error(`worker start failed: ${String(e)}`), { workerStartFailed: true }));
      return;
    }
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      void worker.terminate();
      reject(new ExtractionRefused(`parse exceeded ${TIMEOUT_MS} ms`, "This file took too long to read and was skipped. If it is very large, try splitting it."));
    }, TIMEOUT_MS);
    worker.once("message", (m: { ok: boolean; result?: unknown; refused?: boolean; message?: string }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      void worker.terminate();
      if (m.ok) resolve(m.result);
      else reject(m.refused ? new ExtractionRefused(m.message ?? "refused") : new Error(m.message));
    });
    worker.once("error", (e: Error & { code?: string }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      // ERR_WORKER_OUT_OF_MEMORY when the heap ceiling is hit.
      reject(e.code === "ERR_WORKER_OUT_OF_MEMORY" ? new ExtractionRefused("parse exceeded memory ceiling", "This file needed too much memory to read and was skipped.") : e);
    });
    worker.once("exit", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error(`extraction worker exited with code ${code}`));
    });
  });
}

async function runInProcess(job: ExtractionJob): Promise<unknown> {
  const { runExtractionInProcess } = await import("./inProcess");
  return runExtractionInProcess(job);
}

export async function extractIsolated<J extends ExtractionJob>(job: J): Promise<Result<J["op"]>> {
  const bytes = Buffer.from(job.bytes.buffer, job.bytes.byteOffset, job.bytes.byteLength);
  assertSafeOfficePackage(bytes);
  await acquire();
  try {
    let out: unknown;
    if (workersUnavailable) {
      out = await runInProcess(job);
    } else {
      try {
        out = await runInWorker(job);
      } catch (e) {
        if ((e as { workerStartFailed?: boolean }).workerStartFailed) {
          workersUnavailable = true;
          console.warn("[extraction] worker threads unavailable; parsing in-process behind the guards", e);
          out = await runInProcess(job);
        } else {
          throw e;
        }
      }
    }
    return (typeof out === "string" ? truncateChars(out) : out) as Result<J["op"]>;
  } finally {
    release();
  }
}

export function toUint8(buf: ArrayBuffer | Buffer | Uint8Array): Uint8Array {
  if (buf instanceof Uint8Array) return buf;
  return new Uint8Array(buf);
}
