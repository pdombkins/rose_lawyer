/** Same operations as worker.ts, in the calling thread (fallback only). */
import type { ExtractionJob } from "./isolated";

export async function runExtractionInProcess(job: ExtractionJob): Promise<unknown> {
  const bytes = Buffer.from(job.bytes);
  switch (job.op) {
    case "markdown": {
      const { extractDocumentMarkdownInProcess } = await import("../extractText");
      const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      return extractDocumentMarkdownInProcess(ab, job.fileType ?? "");
    }
    case "pdfPages":
      return (await import("./pdf")).readPdfPages(new Uint8Array(bytes));
    case "docxBody":
      return (await import("../docxTrackedChanges")).extractDocxBodyText(bytes);
    case "docxRaw":
      return (await (await import("mammoth")).extractRawText({ buffer: bytes })).value;
    case "xlsx":
      return (await import("../spreadsheet")).spreadsheetToLLMText(bytes);
    case "pptx":
      return (await import("../officeText")).extractPresentationText(bytes);
  }
}
