"use client";

/**
 * Required MFA set-up (27 Dec 2026). When an admin requires an authenticator
 * app for every account, a user without one is sent here by MfaLoginGate and
 * the backend refuses everything else (mfa_enrollment_required). Any standard
 * authenticator app works; UNSW students already have Microsoft Authenticator.
 */

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { SiteLogo } from "@/app/components/site-logo";
import { PillButton } from "@/app/components/ui/pill-button";
import { useAuth } from "@/app/contexts/AuthContext";
import { supabase } from "@/app/lib/supabase";
import { VerificationCodeInput } from "@/app/components/popups/MfaVerificationPopup";
import { markMfaVerifiedForGate } from "@/app/components/shared/MfaLoginGate";

const cardClassName =
    "rounded-2xl border border-white/70 bg-white/72 px-8 py-8 shadow-[0_4px_14px_rgba(15,23,42,0.045),inset_0_1px_0_rgba(255,255,255,0.86),inset_0_-8px_18px_rgba(255,255,255,0.12)] backdrop-blur-2xl";

type Enrollment = { factorId: string; challengeId: string; qrCode: string; secret: string };

export default function SetupMfaPage() {
    return (
        <Suspense fallback={null}>
            <SetupMfa />
        </Suspense>
    );
}

function SetupMfa() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { user, authLoading, signOut } = useAuth();
    const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
    const [code, setCode] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [showKey, setShowKey] = useState(false);
    const nextPath = safeNextPath(searchParams.get("next"));

    useEffect(() => {
        if (authLoading) return;
        if (!user) {
            router.replace("/login");
            return;
        }
        let cancelled = false;
        (async () => {
            const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
            if (cancelled) return;
            // Already has an authenticator: nothing to set up.
            if (data?.nextLevel === "aal2") {
                router.replace(
                    data.currentLevel === "aal2"
                        ? nextPath
                        : `/verify-mfa?next=${encodeURIComponent(nextPath)}`,
                );
                return;
            }
            // Clear any half-finished set-up from an earlier attempt.
            const { data: factors } = await supabase.auth.mfa.listFactors();
            for (const f of factors?.all ?? []) {
                if (f.status !== "verified") {
                    await supabase.auth.mfa.unenroll({ factorId: f.id }).catch(() => null);
                }
            }
            if (cancelled) return;
            await start();
        })();
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [authLoading, user?.id]);

    async function start() {
        setBusy(true);
        setError(null);
        try {
            const { data, error: enrollError } = await supabase.auth.mfa.enroll({
                factorType: "totp",
                friendlyName: `Rose ${new Date().toISOString().slice(0, 10)}`,
            });
            if (enrollError) throw enrollError;
            const challenge = await supabase.auth.mfa.challenge({ factorId: data.id });
            if (challenge.error) throw challenge.error;
            setEnrollment({
                factorId: data.id,
                challengeId: challenge.data.id,
                qrCode: data.totp.qr_code,
                secret: data.totp.secret,
            });
        } catch (e) {
            setError(e instanceof Error ? e.message : "Could not start set-up.");
        } finally {
            setBusy(false);
        }
    }

    async function verify() {
        if (!enrollment || code.trim().length !== 6) return;
        setBusy(true);
        setError(null);
        const { error: verifyError } = await supabase.auth.mfa.verify({
            factorId: enrollment.factorId,
            challengeId: enrollment.challengeId,
            code: code.trim(),
        });
        setBusy(false);
        if (verifyError) {
            setError("That code didn't match. Check the time on your phone is set automatically, then try the newest code.");
            setCode("");
            return;
        }
        markMfaVerifiedForGate();
        // A fresh page load picks up the upgraded session everywhere.
        window.location.replace(nextPath);
    }

    return (
        <div className="relative flex min-h-dvh items-start justify-center bg-gray-50/80 px-6 pb-10 pt-24 md:pt-32">
            <div className="absolute left-1/2 top-4 -translate-x-1/2 md:top-8">
                <SiteLogo size="lg" asLink />
            </div>
            <div className={`w-full max-w-md ${cardClassName}`}>
                <div className="mb-6 space-y-2">
                    <h1 className="text-2xl font-serif">Set up your authenticator</h1>
                    <p className="text-sm text-gray-500">
                        Rose requires two-step sign-in. Use an authenticator app on your
                        phone — Microsoft Authenticator (already used for your UNSW
                        account) is recommended; Google Authenticator or any other
                        authenticator app also works.
                    </p>
                </div>

                {!enrollment ? (
                    <div className="flex h-24 items-center justify-center text-sm text-gray-500">
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Preparing…
                    </div>
                ) : (
                    <div className="space-y-5">
                        <ol className="list-decimal space-y-1 pl-5 text-sm text-gray-700">
                            <li>In the app, choose Add account → Other account (or Scan a QR code).</li>
                            <li>Scan this code with your phone.</li>
                            <li>Enter the six-digit code the app shows.</li>
                        </ol>
                        <div className="flex justify-center">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={enrollment.qrCode}
                                alt="QR code for your authenticator app"
                                className="h-44 w-44 rounded-lg bg-white p-2"
                            />
                        </div>
                        <div className="text-center text-xs text-gray-500">
                            {showKey ? (
                                <span className="font-mono text-gray-800 break-all">{enrollment.secret}</span>
                            ) : (
                                <button type="button" className="underline" onClick={() => setShowKey(true)}>
                                    Can&apos;t scan? Show the set-up key
                                </button>
                            )}
                        </div>
                        <VerificationCodeInput
                            value={code}
                            onChange={setCode}
                            disabled={busy}
                            autoFocus
                            canSubmit={!busy && code.trim().length === 6}
                            onSubmit={() => void verify()}
                        />
                    </div>
                )}

                {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

                <div className="flex items-center justify-end gap-2 pt-6">
                    <button
                        type="button"
                        onClick={() => void signOut().then(() => router.replace("/login"))}
                        disabled={busy}
                        className="px-3 py-1.5 text-sm font-medium text-gray-600 hover:text-gray-950 disabled:text-gray-400"
                    >
                        Sign out
                    </button>
                    <PillButton
                        tone="black"
                        size="normal"
                        type="button"
                        onClick={() => void verify()}
                        disabled={!enrollment || busy || code.trim().length !== 6}
                    >
                        {busy ? (
                            <span className="inline-flex items-center gap-1.5">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Checking…
                            </span>
                        ) : (
                            "Finish set-up"
                        )}
                    </PillButton>
                </div>
            </div>
        </div>
    );
}

function safeNextPath(value: string | null) {
    if (!value || !value.startsWith("/") || value.startsWith("//")) return "/assistant";
    if (value.startsWith("/setup-mfa") || value.startsWith("/verify-mfa")) return "/assistant";
    return value;
}
