"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/app/contexts/AuthContext";
import { useUserProfile } from "@/app/contexts/UserProfileContext";
import { supabase } from "@/app/lib/supabase";

type GateState = "idle" | "checking" | "required" | "enroll" | "verified";
const MFA_VERIFIED_AT_KEY = "rose:mfa-verified-at";
const MFA_VERIFIED_GRACE_MS = 60_000;

export function MfaLoginGate({ children }: { children: ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const { user } = useAuth();
    const { profile, loading } = useUserProfile();
    const [gateState, setGateState] = useState<GateState>("idle");
    const isVerifyPage = pathname === "/verify-mfa";
    const isSetupPage = pathname === "/setup-mfa";
    // 27 Dec 2026: an admin can require MFA for every account; a user can
    // still opt in on their own (mfa_on_login).
    const mfaGateOn = !!(profile?.mfaOnLogin || profile?.mfaRequired);

    useEffect(() => {
        if (!user) {
            setGateState("idle");
            return;
        }
        if (loading) {
            return;
        }
        if (!mfaGateOn) {
            setGateState("idle");
            return;
        }

        if (hasRecentMfaVerification()) {
            setGateState("verified");
            return;
        }

        let cancelled = false;
        setGateState((previous) =>
            previous === "verified" ? "verified" : "checking",
        );

        async function checkLoginMfa() {
            try {
                const { data, error } =
                    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
                if (error) throw error;
                if (cancelled) return;
                // No authenticator yet, and the admin requires one: set it up.
                if (data.nextLevel !== "aal2") {
                    setGateState(profile?.mfaRequired ? "enroll" : "verified");
                    return;
                }
                setGateState(data.currentLevel === "aal2" ? "verified" : "required");
            } catch {
                if (!cancelled) setGateState("required");
            }
        }

        void checkLoginMfa();

        return () => {
            cancelled = true;
        };
    }, [loading, mfaGateOn, profile?.mfaRequired, user?.id]);

    useEffect(() => {
        if (!user || loading || !mfaGateOn) return;

        if (gateState === "enroll" && !isSetupPage) {
            const search = searchParams.toString();
            const next = `${pathname}${search ? `?${search}` : ""}`;
            router.replace(`/setup-mfa?next=${encodeURIComponent(next)}`);
            return;
        }
        if (gateState === "required" && !isVerifyPage) {
            if (hasRecentMfaVerification()) {
                setGateState("verified");
                return;
            }
            const search = searchParams.toString();
            const next = `${pathname}${search ? `?${search}` : ""}`;
            router.replace(`/verify-mfa?next=${encodeURIComponent(next)}`);
        } else if (gateState === "verified" && isVerifyPage) {
            const next = safeNextPath(searchParams.get("next"));
            router.replace(next);
        }
    }, [
        gateState,
        isVerifyPage,
        isSetupPage,
        loading,
        mfaGateOn,
        pathname,
        router,
        searchParams,
        user,
    ]);

    if (user && loading) {
        return gateState === "verified" ? (
            <>{children}</>
        ) : (
            <FullScreenGateLoader />
        );
    }

    if (user && mfaGateOn) {
        if (gateState === "enroll") {
            return isSetupPage ? <>{children}</> : <FullScreenGateLoader />;
        }
        if (gateState === "required" && isVerifyPage) {
            return <>{children}</>;
        }
        if (gateState === "verified" && isVerifyPage) {
            return <FullScreenGateLoader />;
        }
        if (gateState === "verified") {
            return <>{children}</>;
        }
        if (gateState === "required" && !isVerifyPage) {
            return <FullScreenGateLoader />;
        }
        return <FullScreenGateLoader />;
    }

    return <>{children}</>;
}

function safeNextPath(value: string | null) {
    if (!value || !value.startsWith("/") || value.startsWith("//")) {
        return "/assistant";
    }
    if (value.startsWith("/verify-mfa")) return "/assistant";
    return value;
}

function FullScreenGateLoader() {
    return (
        <div className="flex min-h-dvh items-center justify-center bg-gray-50/80">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-200 border-t-gray-700" />
        </div>
    );
}

export function markMfaVerifiedForGate() {
    window.sessionStorage.setItem(MFA_VERIFIED_AT_KEY, String(Date.now()));
}

function hasRecentMfaVerification() {
    const raw = window.sessionStorage.getItem(MFA_VERIFIED_AT_KEY);
    const verifiedAt = raw ? Number.parseInt(raw, 10) : 0;
    return (
        Number.isFinite(verifiedAt) &&
        Date.now() - verifiedAt < MFA_VERIFIED_GRACE_MS
    );
}
