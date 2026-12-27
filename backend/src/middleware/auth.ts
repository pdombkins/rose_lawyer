import { Request, Response, NextFunction } from "express";
import { createHash } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { syncProfileEmail } from "../lib/userLookup";
import { getMfaRequired } from "../lib/appSettings";

const isDev = process.env.NODE_ENV !== "production";
const devLog = (...args: Parameters<typeof console.log>) => {
  if (isDev) console.log(...args);
};

function summarizeMfaFactors(
  factors: Array<{
    factor_type?: string;
    status?: string;
  }> | null | undefined,
) {
  return (factors ?? []).map((factor) => ({
    type: factor.factor_type ?? "unknown",
    status: factor.status ?? "unknown",
  }));
}

function isLoginMfaBootstrapRoute(req: Request) {
  const path = req.originalUrl.split("?")[0];
  return (
    (req.method === "GET" || req.method === "POST") &&
    (path === "/user/profile" || path === "/users/profile")
  );
}

/**
 * Speed (21 Dec 2026). Every signed-in request used to make three or four
 * sequential Supabase round trips before its route ran: verify the token
 * (Auth API), read the profile to sync the email, read it again for the
 * MFA-on-login preference, and sometimes the assurance level. Now:
 *  - a verified token is remembered for up to TOKEN_TTL_MS (never past its
 *    own expiry), keyed by its SHA-256 — so signing out elsewhere takes at
 *    most that long to bite;
 *  - one profile read serves both the email sync and the MFA preference,
 *    and is remembered for PROFILE_TTL_MS; changing the MFA preference
 *    calls invalidateAuthProfile() so it applies at once;
 *  - an MFA assurance pass is remembered with the token, never a failure.
 */
const TOKEN_TTL_MS = 60_000;
const PROFILE_TTL_MS = 30_000;
const CACHE_MAX = 5_000;

type TokenEntry = {
  userId: string;
  email: string;
  until: number;
  /** The account has at least one verified authenticator factor. */
  hasFactor: boolean;
  /** The token's assurance level ("aal1" | "aal2"), from its own claims. */
  aal: string;
};
type ProfileEntry = { email: string | null; mfaOnLogin: boolean; until: number };
const tokenCache = new Map<string, TokenEntry>();
const profileCache = new Map<string, ProfileEntry>();

let sharedAdmin: SupabaseClient<any, "public", any> | null = null;
function authAdmin() {
  if (!sharedAdmin) {
    sharedAdmin = createClient(
      process.env.SUPABASE_URL ?? "",
      process.env.SUPABASE_SECRET_KEY ?? "",
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
  }
  return sharedAdmin;
}

function remember<K, V>(map: Map<K, V>, key: K, value: V) {
  if (map.size >= CACHE_MAX) {
    const first = map.keys().next();
    if (!first.done) map.delete(first.value);
  }
  map.set(key, value);
}

function tokenKey(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function jwtClaims(token: string): { exp?: number; aal?: string } {
  try {
    return JSON.parse(
      Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8"),
    ) as { exp?: number; aal?: string };
  } catch {
    return {};
  }
}

/** Call after changing a user's profile fields that auth reads (MFA-on-login). */
export function invalidateAuthProfile(userId: string) {
  profileCache.delete(userId);
}

async function loadAuthProfile(
  admin: SupabaseClient<any, "public", any>,
  userId: string,
): Promise<{ entry: ProfileEntry | null; missing: boolean; error?: { message: string; code?: string } }> {
  const cached = profileCache.get(userId);
  if (cached && cached.until > Date.now()) return { entry: cached, missing: false };
  let res = await admin
    .from("user_profiles")
    .select("email, mfa_on_login")
    .eq("user_id", userId)
    .maybeSingle();
  if (res.error?.code === "42703") {
    res = await admin.from("user_profiles").select("email").eq("user_id", userId).maybeSingle();
  }
  if (res.error) return { entry: null, missing: false, error: res.error };
  if (!res.data) return { entry: null, missing: true };
  const row = res.data as { email?: string | null; mfa_on_login?: boolean | null };
  const entry: ProfileEntry = {
    email: row.email ?? null,
    mfaOnLogin: row.mfa_on_login === true,
    until: Date.now() + PROFILE_TTL_MS,
  };
  remember(profileCache, userId, entry);
  return { entry, missing: false };
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const auth = req.headers.authorization ?? "";
  if (!auth.startsWith("Bearer ")) {
    res.status(401).json({ detail: "Missing or invalid Authorization header" });
    return;
  }
  const token = auth.slice(7).trim();

  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) {
    res.status(500).json({ detail: "Server auth is not configured" });
    return;
  }
  const admin = authAdmin();
  const t0 = Date.now();

  const key = tokenKey(token);
  let cached = tokenCache.get(key);
  if (!cached || cached.until <= Date.now()) {
    const { data } = await admin.auth.getUser(token);
    if (!data.user) {
      tokenCache.delete(key);
      res.status(401).json({ detail: "Invalid or expired token" });
      return;
    }
    // The token was just verified by Auth, so its own claims can be read.
    const claims = jwtClaims(token);
    const exp = typeof claims.exp === "number" ? claims.exp * 1000 : null;
    cached = {
      userId: data.user.id,
      email: data.user.email?.toLowerCase() ?? "",
      until: Math.min(Date.now() + TOKEN_TTL_MS, exp ?? Date.now() + TOKEN_TTL_MS),
      hasFactor: (data.user.factors ?? []).some((f) => f.status === "verified"),
      aal: typeof claims.aal === "string" ? claims.aal : "aal1",
    };
    remember(tokenCache, key, cached);
  }

  res.locals.userId = cached.userId;
  res.locals.userEmail = cached.email;
  res.locals.token = token;

  // One profile read for both the email sync and the MFA preference.
  const profile = await loadAuthProfile(admin, cached.userId);
  if (profile.error) {
    devLog("[auth/profile] lookup failed", {
      method: req.method,
      path: req.originalUrl,
      userId: cached.userId,
      error: profile.error.message,
    });
    res.status(500).json({ detail: profile.error.message });
    return;
  }
  const storedEmail = (profile.entry?.email ?? "").trim().toLowerCase();
  if (profile.missing || (cached.email && storedEmail !== cached.email)) {
    const syncError = await syncProfileEmail(admin, cached.userId, cached.email);
    invalidateAuthProfile(cached.userId);
    if (syncError) {
      devLog("[auth/profile-email] sync failed", {
        method: req.method,
        path: req.originalUrl,
        userId: cached.userId,
        error: syncError.message,
      });
    }
  }

  // MFA (27 Dec 2026). When an admin has required it for everyone, an account
  // with no authenticator app can reach only the profile bootstrap route
  // until it sets one up, and a session that has not passed the code can do
  // nothing but that either. A user who opted in (mfa_on_login) keeps the
  // previous behaviour. The token's own aal claim is authoritative: Auth
  // issues a new token when the code is verified.
  res.locals.mfaHasFactor = cached.hasFactor;
  res.locals.mfaAal = cached.aal;
  const mfaRequired = await getMfaRequired();
  if ((mfaRequired || profile.entry?.mfaOnLogin) && !isLoginMfaBootstrapRoute(req)) {
    if (!cached.hasFactor) {
      if (mfaRequired) {
        res.status(403).json({
          code: "mfa_enrollment_required",
          detail: "Set up an authenticator app to continue",
        });
        return;
      }
    } else if (cached.aal !== "aal2") {
      res.status(403).json({
        code: "mfa_verification_required",
        detail: "MFA verification required",
      });
      return;
    }
  }
  res.locals.authMs = Date.now() - t0;
  next();
}

export async function requireMfaIfEnrolled(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const token = typeof res.locals.token === "string" ? res.locals.token : "";
  if (!token) {
    devLog("[auth/mfa] missing auth session", {
      method: req.method,
      path: req.originalUrl,
    });
    res.status(401).json({ detail: "Missing auth session" });
    return;
  }

  const supabaseUrl = process.env.SUPABASE_URL ?? "";
  const serviceKey = process.env.SUPABASE_SECRET_KEY ?? "";

  if (!supabaseUrl || !serviceKey) {
    res.status(500).json({ detail: "Server auth is not configured" });
    return;
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });
  const { data, error } =
    await admin.auth.mfa.getAuthenticatorAssuranceLevel(token);

  if (error) {
    devLog("[auth/mfa] assurance lookup failed", {
      method: req.method,
      path: req.originalUrl,
      userId: res.locals.userId,
      error: error.message,
    });
    res.status(401).json({ detail: error.message });
    return;
  }

  devLog("[auth/mfa] assurance level", {
    method: req.method,
    path: req.originalUrl,
    userId: res.locals.userId,
    currentLevel: data.currentLevel,
    nextLevel: data.nextLevel,
    required: data.nextLevel === "aal2" && data.currentLevel !== "aal2",
  });

  if (isDev) {
    const { data: userData, error: userError } = await admin.auth.getUser(token);
    devLog("[auth/mfa] user factors", {
      method: req.method,
      path: req.originalUrl,
      userId: res.locals.userId,
      factorCount: userData.user?.factors?.length ?? 0,
      factors: summarizeMfaFactors(userData.user?.factors),
      error: userError?.message ?? null,
    });
  }

  if (data.nextLevel === "aal2" && data.currentLevel !== "aal2") {
    devLog("[auth/mfa] verification required", {
      method: req.method,
      path: req.originalUrl,
      userId: res.locals.userId,
    });
    res.status(403).json({
      code: "mfa_verification_required",
      detail: "MFA verification required",
    });
    return;
  }

  next();
}
