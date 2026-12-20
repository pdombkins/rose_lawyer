/**
 * PDF text extraction with a page cap and a character budget, and a count of
 * pages with no text layer (M09). Runs inside the extraction worker.
 */

import { STANDARD_FONT_DATA_URL } from "../chat/types";
import { ExtractionRefused, LIMITS } from "./guards";

type PdfDoc = {
  numPages: number;
  getPage: (n: number) => Promise<{ getTextContent: () => Promise<{ items: { str?: string; hasEOL?: boolean }[] }> }>;
  destroy?: () => Promise<void>;
};

async function openPdf(bytes: Uint8Array): Promise<PdfDoc> {
  const pdfjsLib = (await import("pdfjs-dist/legacy/build/pdf.mjs" as string)) as unknown as {
    getDocument: (opts: unknown) => { promise: Promise<PdfDoc> };
  };
  return pdfjsLib.getDocument({ data: bytes, standardFontDataUrl: STANDARD_FONT_DATA_URL, isEvalSupported: false }).promise;
}

export type PdfPagesResult = {
  pages: { page: number; text: string }[];
  numPages: number;
  textlessPages: number[];
  truncated: boolean;
};

export async function readPdfPages(bytes: Uint8Array): Promise<PdfPagesResult> {
  const pdf = await openPdf(bytes);
  try {
    if (pdf.numPages > LIMITS.maxPdfPages) {
      throw new ExtractionRefused(`${pdf.numPages} pages`, `This PDF has ${pdf.numPages} pages, more than the ${LIMITS.maxPdfPages} Rose can read.`);
    }
    const pages: { page: number; text: string }[] = [];
    const textlessPages: number[] = [];
    let chars = 0;
    let truncated = false;
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const tc = await page.getTextContent();
      const text = tc.items.map((it) => it.str ?? "").join(" ").trim();
      if (!text) textlessPages.push(i);
      if (chars < LIMITS.maxChars) {
        pages.push({ page: i, text });
        chars += text.length;
      } else {
        truncated = true;
      }
    }
    return { pages, numPages: pdf.numPages, textlessPages, truncated };
  } finally {
    await pdf.destroy?.().catch(() => {});
  }
}

/** "2–4, 6" from [2,3,4,6]. */
export function pageRanges(pages: number[]): string {
  const out: string[] = [];
  for (let i = 0; i < pages.length; i++) {
    let j = i;
    while (j + 1 < pages.length && pages[j + 1] === pages[j] + 1) j++;
    out.push(i === j ? `${pages[i]}` : `${pages[i]}–${pages[j]}`);
    i = j;
  }
  return out.join(", ");
}
