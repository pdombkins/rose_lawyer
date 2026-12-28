/**
 * Shared helpers for the K&S reports (28 Dec 2026).
 *
 * Months are keyed 'yyyy-MM' so that they sort and compare correctly. The
 * previous reports keyed months as 'MMM yyyy' and compared the strings, so
 * "Apr 2027" counted as earlier than "Dec 2026".
 */

export type Level = "Partner" | "Senior associate" | "Associate" | "Paralegal" | "Other";

export const LEVELS: Level[] = ["Partner", "Senior associate", "Associate", "Paralegal"];

export const LEVEL_COLOURS: Record<Level, string> = {
  Partner: "hsl(348 45% 25%)",
  "Senior associate": "hsl(348 35% 45%)",
  Associate: "hsl(30 70% 55%)",
  Paralegal: "hsl(45 90% 60%)",
  Other: "hsl(0 0% 70%)",
};

export function levelOf(role: string | null | undefined): Level {
  const r = (role || "").toLowerCase().trim();
  if (r === "partner") return "Partner";
  if (r === "senior_associate" || r === "senior associate") return "Senior associate";
  if (r === "junior_associate" || r === "associate" || r === "junior associate") return "Associate";
  if (r === "paralegal" || r === "legal_assistant" || r === "legal assistant") return "Paralegal";
  return "Other";
}

/** People who appear in the reports: fee earners only. */
export function isFeeEarner(role: string | null | undefined): boolean {
  return levelOf(role) !== "Other";
}

export function monthKey(d: Date | string): string {
  const x = typeof d === "string" ? new Date(d.length === 10 ? `${d}T00:00:00` : d) : d;
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-AU", { month: "short", year: "numeric" });
}

export function monthsBetween(fromKey: string, toKey: string, cap = 24): string[] {
  const out: string[] = [];
  let [y, m] = fromKey.split("-").map(Number);
  const [ty, tm] = toKey.split("-").map(Number);
  while ((y < ty || (y === ty && m <= tm)) && out.length < cap) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
}

export function businessDaysInMonth(key: string): number {
  const [y, m] = key.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  let n = 0;
  for (let d = 1; d <= last; d++) {
    const dow = new Date(y, m - 1, d).getDay();
    if (dow !== 0 && dow !== 6) n++;
  }
  return n;
}

/** Spread hours evenly across the business days from start to end, by month. */
export function spreadByMonth(hours: number, start: Date, end: Date): Map<string, number> {
  const out = new Map<string, number>();
  if (!(hours > 0)) return out;
  const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const e = end < s ? s : new Date(end.getFullYear(), end.getMonth(), end.getDate());
  const days: string[] = [];
  for (let d = new Date(s); d <= e && days.length < 800; d.setDate(d.getDate() + 1)) {
    const dow = d.getDay();
    if (dow !== 0 && dow !== 6) days.push(monthKey(d));
  }
  if (days.length === 0) days.push(monthKey(s));
  const per = hours / days.length;
  days.forEach((k) => out.set(k, (out.get(k) || 0) + per));
  return out;
}

export function aud(n: number, digits = 0): string {
  return n.toLocaleString("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: digits, minimumFractionDigits: digits });
}

export function hrs(n: number): string {
  return `${n.toLocaleString("en-AU", { maximumFractionDigits: 1 })} h`;
}

/** Utilisation bands used by the heatmap. */
export function utilisationBand(pct: number): { bg: string; fg: string; label: string } {
  if (pct <= 0) return { bg: "transparent", fg: "hsl(0 0% 60%)", label: "None" };
  if (pct < 50) return { bg: "hsl(210 40% 94%)", fg: "hsl(210 30% 35%)", label: "Under 50%" };
  if (pct < 80) return { bg: "hsl(45 90% 85%)", fg: "hsl(35 70% 25%)", label: "50–79%" };
  if (pct <= 110) return { bg: "hsl(140 45% 82%)", fg: "hsl(140 50% 20%)", label: "80–110%" };
  return { bg: "hsl(0 70% 85%)", fg: "hsl(0 60% 30%)", label: "Over 110% — overloaded" };
}

export function safeStorageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeStorageSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable — the selection just isn't remembered */
  }
}
