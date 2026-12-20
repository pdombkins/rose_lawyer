import JSZip from "jszip";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

let _sofficeBinaryPaths: string[] | null = null;

function executablePath(filePath: string) {
  try {
    fs.accessSync(filePath, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

function resolveSofficeBinaryPaths(): string[] {
  if (_sofficeBinaryPaths) return _sofficeBinaryPaths;

  const candidates = new Set<string>();
  for (const envName of [
    "SOFFICE_BINARY_PATH",
    "LIBREOFFICE_BINARY_PATH",
    "LIBRE_OFFICE_EXE",
  ]) {
    const value = process.env[envName]?.trim();
    if (value) candidates.add(value);
  }

  const pathDirs = (process.env.PATH ?? "")
    .split(path.delimiter)
    .filter(Boolean);
  for (const dir of pathDirs) {
    candidates.add(path.join(dir, "soffice"));
    candidates.add(path.join(dir, "libreoffice"));
  }

  for (const filePath of [
    "/usr/bin/libreoffice",
    "/usr/bin/soffice",
    "/snap/bin/libreoffice",
    "/opt/libreoffice/program/soffice",
    "/opt/libreoffice7.6/program/soffice",
    "/Applications/LibreOffice.app/Contents/MacOS/soffice",
  ]) {
    candidates.add(filePath);
  }

  _sofficeBinaryPaths = [...candidates].filter(executablePath);
  return _sofficeBinaryPaths;
}

// ── Hardened LibreOffice launcher ─────────────────────────────────────────
// Ported in spirit from Mike OSS 699030f0 / 2.2.0 (GHSA-vf5g-3jpp-hpfj,
// CVE-2026-63278). LibreOffice opens files people upload, and a crafted
// document can make it expand environment variables or read local files
// (e.g. /proc/self/environ) into a link it then fetches. So it never runs
// with what the backend holds:
//
//   - its environment is built from an allowlist and carries no secret;
//   - when the backend is root it runs as a separate numeric user
//     (CONVERT_USER_ID, default 10001), so it cannot read the backend's
//     environment from /proc/<pid>/environ either;
//   - its profile refuses linked content, macros and link updates, and sends
//     HTTP(S) to a proxy on the discard port, so a fetch fails at once;
//   - it is told which importer to use from what the bytes are, and anything
//     that is not a Word/PowerPoint/RTF file is never given to it;
//   - it works in a private scratch directory that is removed afterwards.
//
// This replaces the libreoffice-convert package, which ran soffice with the
// backend's full process.env.

const SOFFICE_ENV_ALLOWLIST = ["PATH", "LANG", "LC_ALL", "TZ"] as const;

export function sofficeEnvironment(
  scratch: string,
  env: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  const result: NodeJS.ProcessEnv = {};
  for (const name of SOFFICE_ENV_ALLOWLIST) {
    if (env[name] !== undefined) result[name] = env[name];
  }
  result.HOME = scratch;
  result.TMPDIR = result.TMP = result.TEMP = scratch;
  return result;
}

const REGISTRY_SETTINGS: [string, string, string][] = [
  ["/org.openoffice.Office.Common/Security/Scripting", "BlockUntrustedRefererLinks", "true"],
  ["/org.openoffice.Office.Common/Security/Scripting", "DisableMacrosExecution", "true"],
  ["/org.openoffice.Office.Common/Security/Scripting", "MacroSecurityLevel", "3"],
  ["/org.openoffice.Office.Writer/Content/Update", "Link", "0"],
  ["/org.openoffice.Office.Calc/Content/Update", "Link", "2"],
  ["/org.openoffice.Inet/Settings", "ooInetProxyType", "2"],
  ["/org.openoffice.Inet/Settings", "ooInetHTTPProxyName", "127.0.0.1"],
  ["/org.openoffice.Inet/Settings", "ooInetHTTPProxyPort", "9"],
  ["/org.openoffice.Inet/Settings", "ooInetHTTPSProxyName", "127.0.0.1"],
  ["/org.openoffice.Inet/Settings", "ooInetHTTPSProxyPort", "9"],
  ["/org.openoffice.Inet/Settings", "ooInetNoProxy", ""],
];

export function sofficeRegistryModifications(): string {
  const items = REGISTRY_SETTINGS.map(
    ([itemPath, name, value]) =>
      `<item oor:path="${itemPath}"><prop oor:name="${name}" oor:op="fuse"><value>${value}</value></prop></item>`,
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<oor:items xmlns:oor="http://openoffice.org/2001/registry" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">',
    ...items,
    "</oor:items>",
    "",
  ].join("\n");
}

/** The uid LibreOffice runs as, or null to run as this process's own user. */
export function sofficeUserId(): number | null {
  if (process.platform === "win32") return null;
  if (process.getuid?.() !== 0) return null;
  const raw = (process.env.CONVERT_USER_ID ?? "10001").trim();
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    console.warn(`[convert] CONVERT_USER_ID=${raw} is not a positive integer; LibreOffice runs as root and could read the backend's environment.`);
    return null;
  }
  return id;
}

/** Whether conversions are isolated from the backend's secrets. For /version. */
export function conversionIsolation(): { clean_env: true; separate_user: boolean } {
  return { clean_env: true, separate_user: sofficeUserId() !== null };
}

type ConvertibleKind = "docx" | "pptx" | "doc" | "ppt" | "rtf";

const IMPORT_FILTERS: Record<ConvertibleKind, string[]> = {
  docx: ["MS Word 2007 XML"],
  pptx: ["Impress MS PowerPoint 2007 XML"],
  doc: ["MS Word 97", "MS Word 95", "MS WinWord 6.0"],
  ppt: ["MS PowerPoint 97", "PowerPoint 3"],
  rtf: ["Rich Text Format"],
};

const OLE2_SIGNATURE = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
const RTF_SIGNATURE = Buffer.from("{\\rtf");

function zipDirectoryNames(bytes: Buffer): Set<string> | null {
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
  if (start === 0xffffffff || start + size > bytes.length) return null;
  const names = new Set<string>();
  let at = start;
  while (at + 46 <= start + size && bytes.readUInt32LE(at) === 0x02014b50) {
    const nameLength = bytes.readUInt16LE(at + 28);
    names.add(bytes.toString("latin1", at + 46, at + 46 + nameLength).replace(/\\/g, "/"));
    at += 46 + nameLength + bytes.readUInt16LE(at + 30) + bytes.readUInt16LE(at + 32);
  }
  return names;
}

function containsUtf16Ci(bytes: Buffer, needle: string): boolean {
  const lower = Buffer.from(bytes);
  for (let i = 0; i < lower.length; i++) {
    if (lower[i] >= 0x41 && lower[i] <= 0x5a) lower[i] += 0x20;
  }
  return lower.includes(Buffer.from(needle, "utf16le"));
}

/** What a file is, from its bytes — never from its name or MIME type. */
export function convertibleKind(bytes: Buffer): ConvertibleKind | null {
  if (bytes.length < 8) return null;
  if (bytes.subarray(0, RTF_SIGNATURE.length).equals(RTF_SIGNATURE)) return "rtf";
  if (bytes.subarray(0, 8).equals(OLE2_SIGNATURE)) {
    if (containsUtf16Ci(bytes, "worddocument")) return "doc";
    if (containsUtf16Ci(bytes, "powerpoint document") || containsUtf16Ci(bytes, "pp40")) return "ppt";
    return null;
  }
  if (bytes.readUInt32LE(0) === 0x04034b50) {
    const names = zipDirectoryNames(bytes);
    if (names?.has("word/document.xml")) return "docx";
    if (names?.has("ppt/presentation.xml")) return "pptx";
  }
  return null;
}

function conversionTimeoutMs(): number {
  const n = Number(process.env.UPLOAD_CONVERT_TIMEOUT_MS);
  return Number.isFinite(n) && n > 0 ? n : 120_000;
}

async function runSoffice(
  binary: string,
  args: string[],
  scratch: string,
  uid: number | null,
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(binary, args, {
      cwd: scratch,
      env: sofficeEnvironment(scratch),
      stdio: ["ignore", "ignore", "pipe"],
      detached: true,
      ...(uid !== null ? { uid, gid: uid } : {}),
    });
    let stderr = "";
    child.stderr?.on("data", (d) => {
      if (stderr.length < 4000) stderr += String(d);
    });
    const timer = setTimeout(() => {
      try {
        if (child.pid) process.kill(-child.pid, "SIGKILL");
      } catch {
        child.kill("SIGKILL");
      }
      reject(new Error("LibreOffice conversion timed out"));
    }, conversionTimeoutMs());
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.on("exit", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`LibreOffice exited with code ${code}: ${stderr.slice(0, 500)}`));
    });
  });
}

async function convertToPdfIsolated(bytes: Buffer): Promise<Buffer> {
  const kind = convertibleKind(bytes);
  if (!kind) {
    throw new Error("Refusing conversion: the file's contents are not a Word, PowerPoint or RTF document.");
  }
  const binaries = resolveSofficeBinaryPaths();
  if (binaries.length === 0) {
    throw new Error(
      "LibreOffice/soffice binary was not found. Ensure Railway uses backend/nixpacks.toml or set SOFFICE_BINARY_PATH/LIBREOFFICE_BINARY_PATH.",
    );
  }
  const uid = sofficeUserId();
  const scratch = await fs.promises.mkdtemp(path.join(os.tmpdir(), "rose-convert-"));
  try {
    const profile = path.join(scratch, "profile");
    const out = path.join(scratch, "out");
    await fs.promises.mkdir(path.join(profile, "user"), { recursive: true });
    await fs.promises.mkdir(out);
    await fs.promises.writeFile(
      path.join(profile, "user", "registrymodifications.xcu"),
      sofficeRegistryModifications(),
    );
    const input = path.join(scratch, `input.${kind}`);
    await fs.promises.writeFile(input, bytes);
    await fs.promises.chmod(scratch, 0o700);
    if (uid !== null) {
      for (const p of [scratch, profile, path.join(profile, "user"), out, input,
        path.join(profile, "user", "registrymodifications.xcu")]) {
        await fs.promises.chown(p, uid, uid);
      }
    }
    let lastError: unknown = null;
    for (const filter of IMPORT_FILTERS[kind]) {
      try {
        await runSoffice(
          binaries[0],
          [
            "--headless",
            "--invisible",
            "--nologo",
            "--nodefault",
            "--norestore",
            "--nolockcheck",
            `-env:UserInstallation=${pathToFileURL(profile).href}`,
            `--infilter=${filter}`,
            "--convert-to",
            "pdf",
            "--outdir",
            out,
            input,
          ],
          scratch,
          uid,
        );
        const pdf = await fs.promises.readFile(path.join(out, "input.pdf"));
        if (pdf.length > 0) return pdf;
      } catch (e) {
        lastError = e;
      }
    }
    throw lastError ?? new Error("LibreOffice produced no PDF");
  } finally {
    await fs.promises.rm(scratch, { recursive: true, force: true }).catch(() => {});
  }
}

/**
 * Some older Windows/Word archives store .docx entries with backslash
 * separators (e.g. `word\document.xml`). Mammoth and LibreOffice both look
 * up entries by exact string and miss those files, producing empty output
 * or conversion failures. Rewrite any such entries to the canonical
 * forward-slash form before handing the buffer off.
 */
export async function normalizeDocxZipPaths(buffer: Buffer): Promise<Buffer> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    return buffer;
  }
  const renames: [string, string][] = [];
  zip.forEach((relativePath) => {
    if (relativePath.includes("\\")) {
      renames.push([relativePath, relativePath.replace(/\\/g, "/")]);
    }
  });
  if (renames.length === 0) return buffer;
  for (const [oldPath, newPath] of renames) {
    const entry = zip.file(oldPath);
    if (!entry) continue;
    const content = await entry.async("nodebuffer");
    zip.remove(oldPath);
    zip.file(newPath, content);
  }
  return zip.generateAsync({ type: "nodebuffer" });
}

/**
 * Convert a Word/PowerPoint/RTF buffer to PDF using LibreOffice, isolated
 * from the backend's secrets (see the launcher notes above).
 * Throws if LibreOffice is not installed or conversion fails.
 */
export async function docxToPdf(buffer: Buffer): Promise<Buffer> {
  const normalized = await normalizeDocxZipPaths(buffer);
  return convertToPdfIsolated(normalized);
}

export function convertedPdfKey(userId: string, docId: string): string {
  return `converted-pdfs/${userId}/${docId}.pdf`;
}
