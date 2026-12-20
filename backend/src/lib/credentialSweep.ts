/**
 * M01 — daily sweep of students' unused credentials.
 *
 *   - Instructors (user_profiles.is_admin = true) are NEVER swept; the flag
 *     is re-read at sweep time, so promoting an account protects its keys
 *     immediately.
 *   - Student credentials — provider API keys, MCP connectors (with their
 *     OAuth tokens, by cascade) and MCP access tokens (PATs) — are deleted
 *     after 30 days without use, after an in-app warning at day 23.
 *   - The idle clock is the latest of last use, creation/update, and the
 *     moment tracking began (app_settings.credential_tracking_started_at),
 *     so nothing is judged on history Rose never recorded.
 *   - Every deletion notifies the student and writes an audit event; the
 *     secret itself is never logged.
 *
 * CREDENTIAL_SWEEP_DISABLED=1 turns the sweep off.
 */

import { recordAudit } from "./audit";
import { getAppSetting } from "./appSettings";
import { notify } from "./notifications";
import { createServerSupabase } from "./supabase";

const DAY = 24 * 60 * 60 * 1000;
export const IDLE_DELETE_DAYS = 30;
export const IDLE_WARN_DAYS = 23;

type Row = {
  id: string;
  user_id: string;
  last_used_at: string | null;
  created_at: string | null;
  updated_at?: string | null;
  expiry_warned_at: string | null;
  label: string;
};

type Source = {
  table: "user_api_keys" | "user_mcp_connectors" | "user_pats";
  select: string;
  label: (r: Record<string, unknown>) => string;
  filter?: (r: Record<string, unknown>) => boolean;
};

const PROVIDER_NAMES: Record<string, string> = {
  claude: "Claude (Anthropic)", gemini: "Gemini (Google)", openai: "OpenAI", openrouter: "OpenRouter",
  courtlistener: "CourtListener", moonshot: "Kimi (Moonshot)", jev: "Jev (TypeSafe)",
};

const SOURCES: Source[] = [
  { table: "user_api_keys", select: "id, user_id, provider, last_used_at, created_at, updated_at, expiry_warned_at",
    label: (r) => `${PROVIDER_NAMES[String(r.provider)] ?? String(r.provider)} API key` },
  { table: "user_mcp_connectors", select: "id, user_id, name, last_used_at, created_at, updated_at, expiry_warned_at",
    label: (r) => `MCP connector "${String(r.name ?? "connector")}"` },
  { table: "user_pats", select: "id, user_id, name, last_used_at, created_at, revoked_at, expiry_warned_at",
    label: (r) => `MCP access token "${String(r.name ?? "token")}"`, filter: (r) => !r.revoked_at },
];

export function idleSince(r: Pick<Row, "last_used_at" | "created_at" | "updated_at">, trackingStart: number): number {
  return Math.max(
    trackingStart,
    ...[r.last_used_at, r.created_at, r.updated_at].filter(Boolean).map((v) => Date.parse(String(v))),
  );
}

const fmt = (ms: number) =>
  new Date(ms).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric", timeZone: "Australia/Sydney" });

export async function sweepUnusedStudentCredentials(now = Date.now()): Promise<{ warned: number; deleted: number }> {
  const db = createServerSupabase();
  const startRaw = await getAppSetting<string | null>("credential_tracking_started_at", null, db);
  if (!startRaw) return { warned: 0, deleted: 0 }; // migration not applied
  const trackingStart = Date.parse(startRaw);
  if (!Number.isFinite(trackingStart)) return { warned: 0, deleted: 0 };

  const { data: admins, error: adminErr } = await db.from("user_profiles").select("user_id").eq("is_admin", true);
  if (adminErr) {
    console.warn("[credentialSweep] could not load admins; sweep skipped", adminErr.message);
    return { warned: 0, deleted: 0 };
  }
  const protectedIds = new Set((admins ?? []).map((a) => String((a as { user_id: string }).user_id)));

  let warned = 0;
  let deleted = 0;
  for (const src of SOURCES) {
    const { data, error } = await db.from(src.table).select(src.select);
    if (error) {
      console.warn(`[credentialSweep] ${src.table} read failed`, error.message);
      continue;
    }
    for (const raw of (data ?? []) as unknown as Record<string, unknown>[]) {
      if (src.filter && !src.filter(raw)) continue;
      const r = raw as unknown as Row;
      if (protectedIds.has(String(r.user_id))) continue;
      const since = idleSince(r, trackingStart);
      const idleDays = (now - since) / DAY;
      const label = src.label(raw);
      const removeOn = since + IDLE_DELETE_DAYS * DAY;

      if (idleDays >= IDLE_DELETE_DAYS) {
        const { error: delErr } = await db.from(src.table).delete().eq("id", r.id).eq("user_id", r.user_id);
        if (delErr) {
          console.warn(`[credentialSweep] delete failed ${src.table}/${r.id}`, delErr.message);
          continue;
        }
        deleted++;
        recordAudit({
          actorId: r.user_id,
          eventType: "account_change",
          detail: { action: "credential_expired", table: src.table, label, idle_days: Math.floor(idleDays) },
        });
        await notify({
          userId: r.user_id,
          kind: "system",
          title: `${label} removed after 30 days without use`,
          body: "Rose removes students' stored keys and tokens that haven't been used for 30 days. Add it again from Account → API Keys whenever you need it.",
          link: "/account/api-keys",
          skipEmail: true,
        });
      } else if (idleDays >= IDLE_WARN_DAYS && !r.expiry_warned_at) {
        await db.from(src.table).update({ expiry_warned_at: new Date(now).toISOString() }).eq("id", r.id);
        warned++;
        await notify({
          userId: r.user_id,
          kind: "system",
          title: `${label} will be removed on ${fmt(removeOn)}`,
          body: `It hasn't been used for ${Math.floor(idleDays)} days. Using it before then keeps it; otherwise you can add it again later.`,
          link: "/account/api-keys",
          skipEmail: true,
        });
      }
    }
  }
  if (warned || deleted) console.log(`[credentialSweep] warned=${warned} deleted=${deleted}`);
  return { warned, deleted };
}
