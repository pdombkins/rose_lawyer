/**
 * Cheap checks run BEFORE any user document is parsed (M03; Mike OSS
 * GHSA-9ghw-q3c6-fr6h class). A small, highly compressible .docx/.pptx/.xlsx
 * can inflate to hundreds of megabytes; these read only the ZIP central
 * directory (sizes the archive itself declares) and refuse an archive whose
 * unpacked size or compression ratio is implausible for a real document.
 * The worker's memory ceiling and deadline (isolated.ts) catch anything that
 * lies about its sizes.
 */

export class ExtractionRefused extends Error {
  readonly userMessage: string;
  constructor(reason: string, userMessage?: string) {
    super(reason);
    this.name = "ExtractionRefused";
    this.userMessage =
      userMessage ??
      "This file couldn't be read safely: it is far larger when unpacked than a normal document.";
  }
}

export const LIMITS = {
  maxZipEntries: 5_000,
  maxZipTotalUncompressed: 150 * 1024 * 1024,
  maxZipEntryUncompressed: 100 * 1024 * 1024,
  maxMainPartRatio: 100,
  maxPdfPages: 2_000,
  maxChars: 2_000_000,
};

const MAIN_PARTS = /^(word\/document\.xml|ppt\/slides\/slide\d+\.xml|xl\/worksheets\/sheet\d+\.xml|xl\/sharedStrings\.xml)$/;

type Entry = { name: string; compressed: number; uncompressed: number };

function centralDirectory(bytes: Buffer): Entry[] | null {
  if (bytes.length < 22 || bytes.readUInt32LE(0) !== 0x04034b50) return null;
  const tailStart = Math.max(0, bytes.length - (22 + 0xffff));
  let eocd = -1;
  for (let at = bytes.length - 22; at >= tailStart; at--) {
    if (bytes.readUInt32LE(at) === 0x06054b50) {
      eocd = at;
      break;
    }
  }
  if (eocd < 0) return null;
  const size = bytes.readUInt32LE(eocd + 12);
  const start = bytes.readUInt32LE(eocd + 16);
  if (start === 0xffffffff || start + size > bytes.length) {
    // ZIP64 or a directory that points past the file: not a normal Office file.
    throw new ExtractionRefused("ZIP64 or malformed central directory");
  }
  const entries: Entry[] = [];
  let at = start;
  while (at + 46 <= start + size && bytes.readUInt32LE(at) === 0x02014b50) {
    const compressed = bytes.readUInt32LE(at + 20);
    const uncompressed = bytes.readUInt32LE(at + 24);
    const nameLength = bytes.readUInt16LE(at + 28);
    const name = bytes.toString("latin1", at + 46, at + 46 + nameLength).replace(/\\/g, "/");
    if (compressed === 0xffffffff || uncompressed === 0xffffffff) {
      throw new ExtractionRefused(`ZIP64 entry ${name}`);
    }
    entries.push({ name, compressed, uncompressed });
    at += 46 + nameLength + bytes.readUInt16LE(at + 30) + bytes.readUInt16LE(at + 32);
  }
  return entries;
}

/** Throws ExtractionRefused for an Office package that would inflate implausibly. */
export function assertSafeOfficePackage(bytes: Buffer): void {
  const entries = centralDirectory(bytes);
  if (!entries) return; // not a ZIP: nothing to inflate
  if (entries.length > LIMITS.maxZipEntries) {
    throw new ExtractionRefused(`${entries.length} entries`);
  }
  let total = 0;
  for (const e of entries) {
    total += e.uncompressed;
    if (e.uncompressed > LIMITS.maxZipEntryUncompressed) {
      throw new ExtractionRefused(`${e.name} unpacks to ${e.uncompressed} bytes`);
    }
    if (MAIN_PARTS.test(e.name) && e.compressed > 0 && e.uncompressed / e.compressed > LIMITS.maxMainPartRatio && e.uncompressed > 4 * 1024 * 1024) {
      throw new ExtractionRefused(`${e.name} compression ratio ${Math.round(e.uncompressed / e.compressed)}:1`);
    }
  }
  if (total > LIMITS.maxZipTotalUncompressed) {
    throw new ExtractionRefused(`package unpacks to ${total} bytes`);
  }
}

export function truncateChars(text: string): string {
  return text.length > LIMITS.maxChars
    ? `${text.slice(0, LIMITS.maxChars)}\n\n[Text truncated at ${LIMITS.maxChars.toLocaleString("en-AU")} characters.]`
    : text;
}
