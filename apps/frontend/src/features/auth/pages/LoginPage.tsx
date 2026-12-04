//2fa
import TwoFactorModal from "../components/verification/TwoFactorModal";
import { useAuth } from "@/hooks/useAuth";

{/*4*/}
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { showToast } from "@/components/ui/toast";

import LoginForm from "../components/LoginForm";
import VerificationModal from "../components/verification/VerificationModal";

import GoogleAuthButton from "../components/GoogleAuthButton";

import {
    verifyEmail,
    resendOTP,
} from "../services/auth.service";

import type { LoginResponse } from "../types/auth.types";

export default function LoginPage()
{
    const navigate = useNavigate();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [email, setEmail] = useState("");
    const [isVerified, setIsVerified] = useState(false);

    const [autoSendError, setAutoSendError] = useState("");
    const [isLimitReached, setIsLimitReached] = useState(false);

    //2fa
    const { verifyTwoFactor } = useAuth();
    const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);

    const [searchParams, setSearchParams] = useSearchParams();

    // Handle Google OAuth callback
    useEffect(() => {
        const twoFactorRequired = searchParams.get("twoFactorRequired");
        const oauthError = searchParams.get("error");

        // Google login requires 2FA
        if (twoFactorRequired === "true") {
            setRequiresTwoFactor(true);
        }

        // Handle OAuth errors
        if (oauthError)
        {
            const errorMessages: Record<string, string> = {
                oauth_failed: "Google authentication failed. Please try again.",
                access_denied: "Google authentication was cancelled.",
                invalid_state: "Invalid OAuth session. Please try again.",
            };

            showToast.error(
                errorMessages[oauthError] ??
                "Google authentication failed. Please try again."
            );
        }

        // Remove query parameters after processing
        if (oauthError)
            setSearchParams({}, { replace: true });
        {/*
            Pour éviter de traiter à nouveau le même retour OAuth
            lorsque l'utilisateur rafraîchit la page.

            plus rediriges vers une nouvelle URL ils disparaissent automatiquement.
            donc le : twoFactorRequired=true disparaît 
        */}

    }, [searchParams, setSearchParams]);

    const handleLoginSuccess = (response: LoginResponse) => {
        if ("requiresTwoFactor" in response)
        {
            setRequiresTwoFactor(true);
            return;
        }

        navigate("/workspaces");
        };

    const handleVerifyTwoFactor = async (code: string) =>
        {
            await verifyTwoFactor({ code });

            navigate("/workspaces");
        };

    const handleEmailNotVerified = async (userEmail: string) => {
        setEmail(userEmail);
        setIsModalOpen(true);
        setIsLimitReached(false);

        try
        {
            await resendOTP(userEmail);
            setAutoSendError("");
        }
        catch (error)
        {
                const message = error instanceof Error
                    ? error.message
                    : "Failed to send verification code.";
            
            if (message.includes("Maximum OTP resend limit reached"))
                setIsLimitReached(true);
            else
                setAutoSendError(message);
        }
    };

    // OTP verifier
    const handleVerify = async (code: string) => {
        await verifyEmail({
            email,
            code,
        });

        setIsModalOpen(false);
        setIsVerified(true);
    };

    // Renvoyer le code OTP
    const handleResend = async () => {
        await resendOTP(email);
        setAutoSendError("");
    };

    return (
    <div className="flex flex-col gap-6">
        {isVerified ? (
            <div className="flex flex-col items-center gap-4 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-500/10 text-3xl text-green-400">
                    ✓
                </div>

                <h1 className="text-3xl font-bold text-text">
                    Email verified!
                </h1>

                <p className="text-sm text-text-muted">
                    Your account has been successfully verified.
                    You can now log in.
                </p>

                <button
                    type="button"
                    onClick={() => setIsVerified(false)}
                    className="w-full rounded-lg bg-primary px-4 py-3 text-center font-semibold text-text hover:bg-primary-hover"
                >
                    Login now
                </button>
            </div>
        ) : (
            <>
                <div className="text-center">
                    <h1 className="text-3xl font-bold text-text">
                        Welcome back
                    </h1>
                    <p className="mt-2 text-sm text-text-muted">
                        Please enter your details
                    </p>
                </div>
                
                <GoogleAuthButton />

                <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-gray-700" />
                    <span className="text-sm text-text-muted">OR</span>
                    <div className="h-px flex-1 bg-gray-700" />
                </div>

                <LoginForm
                    onLoginSuccess={handleLoginSuccess}
                    onEmailNotVerified={handleEmailNotVerified}
                />

                <div className="flex justify-end">
                    <Link
                        to="/forgot-password"
                        className="text-sm font-medium text-blue-500 hover:underline"
                    >
                        Forgot password?
                    </Link>
                </div>

                <p className="text-center text-sm text-text-muted">
                    Don't have an account?{" "}
                    <Link
                        to="/signup"
                        className="font-medium text-blue-500 hover:underline"
                    >
                        Sign up
                    </Link>
                </p>
            </>
        )}

        <VerificationModal
            isOpen={isModalOpen}
            email={email}
            onClose={() => setIsModalOpen(false)}
            onVerify={handleVerify}
            onResend={handleResend}
            autoSendError={autoSendError}
            isLimitReached={isLimitReached}
        />

        <TwoFactorModal
            isOpen={requiresTwoFactor}
            onClose={() => setRequiresTwoFactor(false)}
            onVerify={handleVerifyTwoFactor}
        />
    </div>
);
}