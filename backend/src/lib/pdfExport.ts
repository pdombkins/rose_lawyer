/**
 * Markdown → PDF, generated directly in the backend with pdfkit.
 *
 * Replaces the old DOCX → LibreOffice → PDF route for exports. Production has
 * no LibreOffice (Railway's Railpack ignores nixpacks.toml), so that route
 * always failed — and LibreOffice is the component behind CVE-2026-63278
 * (Mike OSS GHSA-vf5g-3jpp-hpfj), so it is better not to need it at all.
 *
 * Supports what Rose's outputs actually use: headings, paragraphs with
 * **bold** / *italic* / `code`, bulleted and numbered lists, block quotes,
 * fenced code blocks, horizontal rules and pipe tables. Fonts are DejaVu
 * (Serif for body, Sans for headings, Mono for code), embedded so Unicode
 * text — em dashes, §, ¶, curly quotes, Māori macrons — renders correctly.
 */

import fs from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";

type Fonts = {
  body: string;
  bold: string;
  italic: string;
  boldItalic: string;
  heading: string;
  mono: string;
};

function fontDir(): string {
  const pkg = require.resolve("dejavu-fonts-ttf/package.json");
  return path.join(path.dirname(pkg), "ttf");
}

function loadFonts(doc: PDFKit.PDFDocument): Fonts {
  const dir = fontDir();
  const reg = (name: string, file: string) => {
    doc.registerFont(name, fs.readFileSync(path.join(dir, file)));
    return name;
  };
  return {
    body: reg("body", "DejaVuSerif.ttf"),
    bold: reg("bold", "DejaVuSerif-Bold.ttf"),
    italic: reg("italic", "DejaVuSerif-Italic.ttf"),
    boldItalic: reg("boldItalic", "DejaVuSerif-BoldItalic.ttf"),
    heading: reg("heading", "DejaVuSans-Bold.ttf"),
    mono: reg("mono", "DejaVuSansMono.ttf"),
  };
}

type Span = { text: string; bold: boolean; italic: boolean; code: boolean };

/** Split one line of markdown into styled spans (**bold**, *italic*, `code`). */
export function parseInline(line: string): Span[] {
  const spans: Span[] = [];
  const re = /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|__[^_]+__|\*[^*\s][^*]*\*|_[^_\s][^_]*_|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  for (const m of line.matchAll(re)) {
    const at = m.index ?? 0;
    if (at > last) spans.push({ text: line.slice(last, at), bold: false, italic: false, code: false });
    const t = m[0];
    if (t.startsWith("***")) spans.push({ text: t.slice(3, -3), bold: true, italic: true, code: false });
    else if (t.startsWith("**") || t.startsWith("__")) spans.push({ text: t.slice(2, -2), bold: true, italic: false, code: false });
    else if (t.startsWith("`")) spans.push({ text: t.slice(1, -1), bold: false, italic: false, code: true });
    else if (t.startsWith("[")) {
      const lm = t.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      spans.push({ text: lm ? `${lm[1]} (${lm[2]})` : t, bold: false, italic: false, code: false });
    } else spans.push({ text: t.slice(1, -1), bold: false, italic: true, code: false });
    last = at + t.length;
  }
  if (last < line.length) spans.push({ text: line.slice(last), bold: false, italic: false, code: false });
  return spans.filter((s) => s.text.length > 0);
}

const BODY_SIZE = 11;
const LINE_GAP = 2;

function writeSpans(
  doc: PDFKit.PDFDocument,
  fonts: Fonts,
  spans: Span[],
  opts: { x?: number; width?: number; size?: number; indent?: number } = {},
) {
  const size = opts.size ?? BODY_SIZE;
  if (spans.length === 0) spans = [{ text: " ", bold: false, italic: false, code: false }];
  spans.forEach((s, i) => {
    const font = s.code ? fonts.mono : s.bold && s.italic ? fonts.boldItalic : s.bold ? fonts.bold : s.italic ? fonts.italic : fonts.body;
    doc.font(font).fontSize(s.code ? size - 1 : size);
    const last = i === spans.length - 1;
    const base: PDFKit.Mixins.TextOptions = { continued: !last, lineGap: LINE_GAP };
    if (i === 0 && opts.x !== undefined) doc.text(s.text, opts.x, doc.y, { ...base, width: opts.width, indent: opts.indent });
    else doc.text(s.text, { ...base, width: opts.width });
  });
}

function isTableRow(line: string) {
  return /^\s*\|.*\|\s*$/.test(line);
}
function isTableSeparator(line: string) {
  return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line);
}
function tableCells(line: string): string[] {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
}

function drawTable(doc: PDFKit.PDFDocument, fonts: Fonts, rows: string[][], left: number, width: number) {
  const cols = Math.max(...rows.map((r) => r.length));
  const colW = width / cols;
  const pad = 4;
  const size = BODY_SIZE - 2;
  rows.forEach((row, ri) => {
    const font = ri === 0 ? fonts.bold : fonts.body;
    doc.font(font).fontSize(size);
    const heights = Array.from({ length: cols }, (_, ci) =>
      doc.heightOfString(stripInline(row[ci] ?? ""), { width: colW - pad * 2 }),
    );
    const h = Math.max(...heights) + pad * 2;
    if (doc.y + h > doc.page.height - doc.page.margins.bottom) doc.addPage();
    const y = doc.y;
    if (ri === 0) doc.save().rect(left, y, width, h).fill("#f1f1f1").restore();
    for (let ci = 0; ci < cols; ci++) {
      doc.font(font).fontSize(size).fillColor("#000").text(stripInline(row[ci] ?? ""), left + ci * colW + pad, y + pad, { width: colW - pad * 2 });
      doc.save().lineWidth(0.5).strokeColor("#999").rect(left + ci * colW, y, colW, h).stroke().restore();
    }
    doc.x = left;
    doc.y = y + h;
  });
  doc.moveDown(0.6);
}

function stripInline(s: string): string {
  return parseInline(s).map((x) => x.text).join("");
}

/** Render a title and markdown body to a PDF buffer. */
export async function markdownToPdf(title: string, markdown: string): Promise<Buffer> {
  const doc = new PDFDocument({ size: "A4", margins: { top: 64, bottom: 64, left: 64, right: 64 }, bufferPages: true, info: { Title: title || "Export", Producer: "Rose" } });
  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  const fonts = loadFonts(doc);
  const left = doc.page.margins.left;
  const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;

  if (title) {
    doc.font(fonts.heading).fontSize(20).fillColor("#000").text(title, { width });
    doc.moveDown(0.8);
  }

  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trimEnd();

    if (/^```/.test(line.trim())) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i].trim())) code.push(lines[i++]);
      doc.font(fonts.mono).fontSize(BODY_SIZE - 2).fillColor("#222").text(code.join("\n") || " ", left + 10, doc.y, { width: width - 20, lineGap: 1 });
      doc.fillColor("#000").moveDown(0.6);
      doc.x = left;
      continue;
    }
    if (isTableRow(line) && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const rows = [tableCells(line)];
      i += 2;
      while (i < lines.length && isTableRow(lines[i])) rows.push(tableCells(lines[i++]));
      i--;
      drawTable(doc, fonts, rows, left, width);
      continue;
    }
    if (line.trim() === "") {
      doc.moveDown(0.5);
      continue;
    }
    if (/^\s*([-*_])\s*(\1\s*){2,}$/.test(line)) {
      const y = doc.y + 4;
      doc.save().lineWidth(0.5).strokeColor("#999").moveTo(left, y).lineTo(left + width, y).stroke().restore();
      doc.y = y + 8;
      continue;
    }
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      const sizes = [17, 15, 13, 12, 11, 11];
      doc.moveDown(0.4);
      doc.font(fonts.heading).fontSize(sizes[h[1].length - 1]).fillColor("#000").text(stripInline(h[2]), left, doc.y, { width });
      doc.moveDown(0.3);
      continue;
    }
    const quote = line.match(/^\s*>\s?(.*)$/);
    if (quote) {
      const y0 = doc.y;
      doc.fillColor("#333");
      writeSpans(doc, fonts, parseInline(quote[1]), { x: left + 14, width: width - 14 });
      doc.save().lineWidth(2).strokeColor("#bbb").moveTo(left + 4, y0).lineTo(left + 4, doc.y).stroke().restore();
      doc.fillColor("#000");
      doc.x = left;
      continue;
    }
    const bullet = line.match(/^(\s*)[-*+]\s+(.*)$/);
    const numbered = line.match(/^(\s*)(\d+[.)])\s+(.*)$/);
    if (bullet || numbered) {
      const depth = Math.min(Math.floor(((bullet ?? numbered)![1].length) / 2), 4);
      const marker = bullet ? "•" : numbered![2];
      const text = bullet ? bullet[2] : numbered![3];
      const indent = left + 14 + depth * 16;
      const y = doc.y;
      doc.font(fonts.body).fontSize(BODY_SIZE).fillColor("#000").text(marker, indent - 14, y, { width: 14, lineBreak: false });
      doc.y = y;
      writeSpans(doc, fonts, parseInline(text), { x: indent + 4, width: left + width - indent - 4 });
      doc.x = left;
      continue;
    }
    doc.fillColor("#000");
    writeSpans(doc, fonts, parseInline(line), { x: left, width });
    doc.moveDown(0.35);
  }

  // Page numbers.
  const range = doc.bufferedPageRange();
  for (let p = range.start; p < range.start + range.count; p++) {
    doc.switchToPage(p);
    const bottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    doc.font(fonts.body).fontSize(8).fillColor("#666").text(`${p + 1} / ${range.count}`, left, doc.page.height - 40, { width, align: "center", lineBreak: false });
    doc.page.margins.bottom = bottom;
  }
  doc.end();
  return done;
}
