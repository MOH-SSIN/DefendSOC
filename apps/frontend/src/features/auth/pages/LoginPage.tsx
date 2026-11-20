
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import LoginForm from "../components/LoginForm";
import VerificationModal from "../components/verification/VerificationModal";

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

    const [autoSendError, setAutoSendError] = useState("");
    const [isLimitReached, setIsLimitReached] = useState(false);

    const handleLoginSuccess = (response: LoginResponse) => {
        if ("requiresTwoFactor" in response)
        {
            // hna fin angre 2fa inch2alhe
            return;
        }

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
    };

    // Renvoyer le code OTP
    const handleResend = async () => {
        await resendOTP(email);
        setAutoSendError("");
    };

    return (
        <div className="flex flex-col gap-6">
            <div className="text-center">
                <h1 className="text-3xl font-bold text-white">
                    Welcome back
                </h1>
                <p className="mt-2 text-sm text-gray-400">
                    Please enter your details
                </p>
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

            <p className="text-center text-sm text-gray-400">
                Don't have an account?{" "}
                <Link
                    to="/signup"
                    className="font-medium text-blue-500 hover:underline"
                >
                    Sign up
                </Link>
            </p>

            <VerificationModal
                isOpen={isModalOpen}
                email={email}
                onClose={() => setIsModalOpen(false)}
                onVerify={handleVerify}
                onResend={handleResend}
                autoSendError={autoSendError}
                isLimitReached={isLimitReached}
            />
        </div>
    );
}
