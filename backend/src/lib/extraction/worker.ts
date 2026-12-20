/**
 * Extraction worker thread (M03). Parses one user document and posts the
 * result back. Runs with a V8 heap ceiling and is terminated by the parent
 * at its deadline, so a hostile file costs this worker — never the API's
 * event loop or heap.
 */

import { parentPort, workerData } from "node:worker_threads";
import type { ExtractionJob } from "./isolated";

async function run(job: ExtractionJob): Promise<unknown> {
  const bytes = Buffer.from(job.bytes);
  switch (job.op) {
    case "markdown": {
      const { extractDocumentMarkdownInProcess } = await import("../extractText");
      const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      return extractDocumentMarkdownInProcess(ab, job.fileType ?? "");
    }
    case "pdfPages": {
      const { readPdfPages } = await import("./pdf");
      return readPdfPages(new Uint8Array(bytes));
    }
    case "docxBody": {
      const { extractDocxBodyText } = await import("../docxTrackedChanges");
      return extractDocxBodyText(bytes);
    }
    case "docxRaw": {
      const mammoth = await import("mammoth");
      return (await mammoth.extractRawText({ buffer: bytes })).value;
    }
    case "xlsx": {
      const { spreadsheetToLLMText } = await import("../spreadsheet");
      return spreadsheetToLLMText(bytes);
    }
    case "pptx": {
      const { extractPresentationText } = await import("../officeText");
      return extractPresentationText(bytes);
    }
    default:
      throw new Error(`unknown extraction op ${(job as { op: string }).op}`);
  }
}

run(workerData as ExtractionJob).then(
  (result) => parentPort?.postMessage({ ok: true, result }),
  (error: unknown) =>
    parentPort?.postMessage({
      ok: false,
      refused: error instanceof Error && error.name === "ExtractionRefused",
      message: error instanceof Error ? error.message : String(error),
    }),
);
