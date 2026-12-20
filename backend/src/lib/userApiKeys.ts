import { getAppSetting } from "./appSettings";
import { IDLE_DELETE_DAYS, idleSince } from "./credentialSweep";
import { markApiKeyUsed } from "./credentialUse";
import crypto from "crypto";
import { createServerSupabase } from "./supabase";
import type { UserApiKeys } from "./llm";

type Db = ReturnType<typeof createServerSupabase>;
export type ApiKeyProvider =
    | "claude"
    | "gemini"
    | "openai"
    | "openrouter"
    | "courtlistener"
    | "moonshot"
    | "jev";
export type ApiKeySource = "user" | "env" | null;
export type ApiKeyStatus = Record<ApiKeyProvider, boolean> & {
    sources: Record<ApiKeyProvider, ApiKeySource>;
    /** M01: when each user-stored key was last used, and (students only) when it will be removed. */
    usage?: Partial<Record<ApiKeyProvider, { last_used_at: string | null; removes_on: string | null }>>;
    /** M01: true for instructors (is_admin) — their keys are never removed for being unused. */
    credentials_protected?: boolean;
};

type EncryptedKeyRow = {
    provider: ApiKeyProvider;
    encrypted_key: string;
    iv: string;
    auth_tag: string;
};

const PROVIDERS: ApiKeyProvider[] = [
    "claude",
    "gemini",
    "openai",
    "openrouter",
    "courtlistener",
    "moonshot",
    "jev",
];

function envApiKey(provider: ApiKeyProvider): string | null {
    switch (provider) {
        case "claude":
            return (
                process.env.ANTHROPIC_API_KEY?.trim() ||
                process.env.CLAUDE_API_KEY?.trim() ||
                null
            );
        case "gemini":
            return process.env.GEMINI_API_KEY?.trim() || null;
        case "openai":
            return process.env.OPENAI_API_KEY?.trim() || null;
        case "openrouter":
            return process.env.OPENROUTER_API_KEY?.trim() || null;
        case "courtlistener":
            return process.env.COURTLISTENER_API_TOKEN?.trim() || null;
        case "moonshot":
            // A self-hosted Kimi endpoint needs no key — report configured.
            return (
                process.env.MOONSHOT_API_KEY?.trim() ||
                process.env.KIMI_BASE_URL?.trim() ||
                null
            );
        case "jev":
            return process.env.TYPESAFE_API_KEY?.trim() || null;
        default:
            return null;
    }
}

export function hasEnvApiKey(provider: ApiKeyProvider): boolean {
    return !!envApiKey(provider);
}

function encryptionKey(): Buffer {
    const secret = process.env.USER_API_KEYS_ENCRYPTION_SECRET;
    if (!secret) {
        throw new Error("USER_API_KEYS_ENCRYPTION_SECRET is not configured");
    }
    return crypto.scryptSync(secret, "mike-user-api-keys-v1", 32);
}

function encrypt(value: string): Omit<EncryptedKeyRow, "provider"> {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
    const encrypted = Buffer.concat([
        cipher.update(value, "utf8"),
        cipher.final(),
    ]);
    return {
        encrypted_key: encrypted.toString("base64"),
        iv: iv.toString("base64"),
        auth_tag: cipher.getAuthTag().toString("base64"),
    };
}

function decrypt(row: EncryptedKeyRow): string | null {
    try {
        const decipher = crypto.createDecipheriv(
            "aes-256-gcm",
            encryptionKey(),
            Buffer.from(row.iv, "base64"),
        );
        decipher.setAuthTag(Buffer.from(row.auth_tag, "base64"));
        const decrypted = Buffer.concat([
            decipher.update(Buffer.from(row.encrypted_key, "base64")),
            decipher.final(),
        ]);
        return decrypted.toString("utf8");
    } catch (err) {
        console.error("[user-api-keys] failed to decrypt stored key", {
            provider: row.provider,
            error: err instanceof Error ? err.message : String(err),
        });
        return null;
    }
}

function isProvider(value: string): value is ApiKeyProvider {
    return (PROVIDERS as string[]).includes(value);
}

export function normalizeApiKeyProvider(value: string): ApiKeyProvider | null {
    return isProvider(value) ? value : null;
}

export async function getUserApiKeyStatus(
    userId: string,
    db: Db = createServerSupabase(),
): Promise<ApiKeyStatus> {
    const status: ApiKeyStatus = {
        claude: false,
        gemini: false,
        openai: false,
        openrouter: false,
        courtlistener: false,
        moonshot: false,
        jev: false,
        sources: {
            claude: null,
            gemini: null,
            openai: null,
            openrouter: null,
            courtlistener: null,
            moonshot: null,
            jev: null,
        },
    };

    for (const provider of PROVIDERS) {
        if (hasEnvApiKey(provider)) {
            status[provider] = true;
            status.sources[provider] = "env";
        }
    }

    const { data, error } = await db
        .from("user_api_keys")
        .select("provider, last_used_at, created_at, updated_at")
        .eq("user_id", userId);
    if (error) throw error;

    const [{ data: profile }, trackingStart] = await Promise.all([
        db.from("user_profiles").select("is_admin").eq("user_id", userId).maybeSingle(),
        getAppSetting<string | null>("credential_tracking_started_at", null, db),
    ]);
    const isProtected = (profile as { is_admin?: boolean } | null)?.is_admin === true;
    status.credentials_protected = isProtected;
    status.usage = {};

    for (const row of data ?? []) {
        const provider = normalizeApiKeyProvider(String(row.provider));
        if (provider && !status[provider]) {
            status[provider] = true;
            status.sources[provider] = "user";
        }
        if (provider) {
            const r = row as { last_used_at: string | null; created_at: string | null; updated_at: string | null };
            const start = trackingStart ? Date.parse(trackingStart) : NaN;
            const removesOn =
                isProtected || !Number.isFinite(start)
                    ? null
                    : new Date(idleSince(r, start) + IDLE_DELETE_DAYS * 24 * 60 * 60 * 1000).toISOString();
            status.usage[provider] = { last_used_at: r.last_used_at, removes_on: removesOn };
        }
    }

    return status;
}

export async function getUserApiKeys(
    userId: string,
    db: Db = createServerSupabase(),
): Promise<UserApiKeys> {
    const apiKeys: UserApiKeys = {
        claude: envApiKey("claude"),
        gemini: envApiKey("gemini"),
        openai: envApiKey("openai"),
        openrouter: envApiKey("openrouter"),
        courtlistener: envApiKey("courtlistener"),
        // Actual key only — envApiKey("moonshot") may return KIMI_BASE_URL
        // as a "configured" marker for status display, which must never be
        // used as a bearer token.
        moonshot: process.env.MOONSHOT_API_KEY?.trim() || null,
    };

    const { data, error } = await db
        .from("user_api_keys")
        .select("provider, encrypted_key, iv, auth_tag")
        .eq("user_id", userId);
    if (error) throw error;

    for (const row of (data ?? []) as EncryptedKeyRow[]) {
        const provider = normalizeApiKeyProvider(row.provider);
        if (!provider) continue;
        if (apiKeys[provider]?.trim()) continue;
        const value = decrypt(row);
        // M01: reading a user-stored key to call its provider is "use".
        // A getter records it (hourly, fire-and-forget) at the point the key
        // is actually handed to a client; presence checks use hasApiKey().
        rawKeys.set(apiKeys, { ...(rawKeys.get(apiKeys) ?? {}), [provider]: value });
        Object.defineProperty(apiKeys, provider, {
            enumerable: true,
            configurable: true,
            get() {
                markApiKeyUsed(userId, provider);
                return value;
            },
            set(v) {
                Object.defineProperty(apiKeys, provider, { value: v, writable: true, enumerable: true, configurable: true });
            },
        });
    }

    return apiKeys;
}

/** Keys read without counting as use (M01), for presence checks only. */
const rawKeys = new WeakMap<object, Partial<Record<string, string | null>>>();

export function hasApiKey(apiKeys: UserApiKeys, provider: keyof UserApiKeys): boolean {
    const raw = rawKeys.get(apiKeys);
    if (raw && provider in raw) return !!raw[provider]?.trim();
    const d = Object.getOwnPropertyDescriptor(apiKeys, provider);
    const v = d && "value" in d ? (d.value as string | null | undefined) : undefined;
    return !!v?.trim();
}

export async function saveUserApiKey(
    userId: string,
    provider: ApiKeyProvider,
    value: string | null,
    db: Db = createServerSupabase(),
): Promise<void> {
    const normalized = value?.trim() || null;
    if (!normalized) {
        const { error } = await db
            .from("user_api_keys")
            .delete()
            .eq("user_id", userId)
            .eq("provider", provider);
        if (error) throw error;
        return;
    }

    const { error } = await db.from("user_api_keys").upsert(
        {
            user_id: userId,
            provider,
            ...encrypt(normalized),
            updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,provider" },
    );
    if (error) throw error;
}
