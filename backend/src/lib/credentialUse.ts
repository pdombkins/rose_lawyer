/**
 * M01 — record when a stored credential is used (Mike OSS #1063, adapted).
 * Fire-and-forget, at most once an hour per credential, never throws.
 * "Use" = a decrypted key or token handed to its service for a call; listing
 * models or showing settings is not use.
 */

import { createServerSupabase } from "./supabase";

const HOUR = 60 * 60 * 1000;
const recent = new Map<string, number>();

function throttled(key: string): boolean {
  const now = Date.now();
  const last = recent.get(key);
  if (last && now - last < HOUR) return true;
  recent.set(key, now);
  return false;
}

function stamp(table: string, match: Record<string, string>) {
  const cutoff = new Date(Date.now() - HOUR).toISOString();
  let q = createServerSupabase()
    .from(table)
    .update({ last_used_at: new Date().toISOString(), expiry_warned_at: null });
  for (const [k, v] of Object.entries(match)) q = q.eq(k, v);
  void q
    .or(`last_used_at.is.null,last_used_at.lt.${cutoff}`)
    .then(({ error }) => {
      if (error) console.warn(`[credentialUse] ${table} stamp failed:`, error.message);
    });
}

export function markApiKeyUsed(userId: string, provider: string): void {
  if (throttled(`k:${userId}:${provider}`)) return;
  stamp("user_api_keys", { user_id: userId, provider });
}

export function markMcpConnectorUsed(connectorId: string): void {
  if (throttled(`m:${connectorId}`)) return;
  stamp("user_mcp_connectors", { id: connectorId });
}
