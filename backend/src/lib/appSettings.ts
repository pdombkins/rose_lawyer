/**
 * App-wide settings (shared instance config), stored in the `app_settings`
 * key/value table and managed by admins. Read/written via the service role,
 * so these bypass RLS.
 */

import { createServerSupabase } from "./supabase";

type Db = ReturnType<typeof createServerSupabase>;

export const APP_SETTING_KEYS = {
  /** Has the operator obtained Jade.io's written permission to access it via this tool? */
  jadeAccessApproved: "jade_access_approved",
  /** Every account must use an authenticator app (27 Dec 2026). */
  mfaRequired: "mfa_required",
} as const;

export async function getAppSetting<T>(key: string, fallback: T, db?: Db): Promise<T> {
  const client = db ?? createServerSupabase();
  const { data, error } = await client
    .from("app_settings")
    .select("value")
    .eq("key", key)
    .maybeSingle();
  if (error || !data) return fallback;
  const value = (data as { value: T }).value;
  return value === null || value === undefined ? fallback : value;
}

export async function setAppSetting(
  key: string,
  value: unknown,
  updatedBy?: string,
  db?: Db,
): Promise<void> {
  const client = db ?? createServerSupabase();
  await client.from("app_settings").upsert(
    {
      key,
      value,
      updated_by: updatedBy ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" },
  );
}

/** Defaults to false — no Jade.io approval unless an admin has turned it on. */
export async function getJadeAccessApproved(db?: Db): Promise<boolean> {
  return getAppSetting<boolean>(APP_SETTING_KEYS.jadeAccessApproved, false, db);
}

// Read on every signed-in request (requireAuth), so cached briefly.
let mfaRequiredCache: { value: boolean; until: number } | null = null;

/** Defaults to false. Also enforced in the database for K&S (public.mfa_required()). */
export async function getMfaRequired(db?: Db): Promise<boolean> {
  if (mfaRequiredCache && mfaRequiredCache.until > Date.now()) return mfaRequiredCache.value;
  const value = (await getAppSetting<boolean>(APP_SETTING_KEYS.mfaRequired, false, db)) === true;
  mfaRequiredCache = { value, until: Date.now() + 30_000 };
  return value;
}

export function invalidateMfaRequired() {
  mfaRequiredCache = null;
}
