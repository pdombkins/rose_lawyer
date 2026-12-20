/**
 * Document → markdown/text extraction shared by tabular review (routes) and
 * the tabular_ask agent tool (C025). Lifted from routes/tabular.ts.
 */

import { normalizeDocxZipPaths } from "./convert";
import { ExtractionRefused } from "./extraction/guards";
import { extractIsolated } from "./extraction/isolated";
import { readPdfPages } from "./extraction/pdf";
import {
    isPresentationDocumentType,
    isSpreadsheetDocumentType,
    isWordDocumentType,
} from "./documentTypes";
import { extractPresentationText } from "./officeText";
import { spreadsheetToLLMText } from "./spreadsheet";

/**
 * Extract a document as markdown in an isolated worker (M03). Never throws:
 * a refused or failed parse returns a bracketed notice the model and the
 * user can read, as the in-process extractor returned "" before.
 */
export async function extractDocumentMarkdown(
    buf: ArrayBuffer,
    fileType: string | null | undefined,
): Promise<string> {
    try {
        return await extractIsolated({
            op: "markdown",
            bytes: new Uint8Array(buf),
            fileType: fileType ?? "",
        });
    } catch (e) {
        console.warn("[extractDocumentMarkdown] isolated parse failed", e);
        return e instanceof ExtractionRefused
            ? `[${e.userMessage}]`
            : "[This file couldn't be read.]";
    }
}

export async function extractDocumentMarkdownInProcess(
    buf: ArrayBuffer,
    fileType: string | null | undefined,
): Promise<string> {
    const normalizedType = (fileType ?? "").toLowerCase();
    if (normalizedType === "pdf") return extractPdfMarkdown(buf);
    if (normalizedType === "docx") return extractDocxMarkdown(buf);
    if (isSpreadsheetDocumentType(normalizedType)) {
        // SheetJS handles .xlsx/.xlsm/.xls directly, no PDF detour.
        return spreadsheetToLLMText(Buffer.from(buf));
    }
    if (normalizedType === "pptx") {
        return extractPresentationText(Buffer.from(buf));
    }
    if (
        isPresentationDocumentType(normalizedType) ||
        isWordDocumentType(normalizedType)
    ) {
        // Legacy .doc/.ppt: previously converted to PDF through LibreOffice,
        // which must never open an uploaded file (CVE-2026-63278 /
        // GHSA-vf5g-3jpp-hpfj). No text is extracted; re-save as .docx/.pptx.
        return "";
    }
    return extractDocxMarkdown(buf);
}

async function extractPdfMarkdown(buf: ArrayBuffer): Promise<string> {
    try {
        const r = await readPdfPages(new Uint8Array(buf));
        return r.pages
            .filter((p) => p.text)
            .map((p) => `## Page ${p.page}\n\n${p.text}`)
            .join("\n\n");
    } catch (e) {
        if (e instanceof ExtractionRefused) throw e;
        return "";
    }
}

async function extractDocxMarkdown(buf: ArrayBuffer): Promise<string> {
    try {
        const mammoth = await import("mammoth");
        const normalized = await normalizeDocxZipPaths(Buffer.from(buf));
        const { value: html } = await mammoth.convertToHtml({
            buffer: normalized,
        });
        return html
            .replace(
                /<h([1-6])[^>]*>(.*?)<\/h\1>/gi,
                (_, l, t) => "#".repeat(Number(l)) + " " + t + "\n\n",
            )
            .replace(/<strong[^>]*>(.*?)<\/strong>/gi, "**$1**")
            .replace(/<li[^>]*>(.*?)<\/li>/gi, "- $1\n")
            .replace(/<p[^>]*>(.*?)<\/p>/gi, "$1\n\n")
            .replace(/<[^>]+>/g, "")
            .replace(/&nbsp;/g, " ")
            .replace(/&amp;/g, "&")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/\n{3,}/g, "\n\n")
            .trim();
    } catch {
        return "";
    }
}

