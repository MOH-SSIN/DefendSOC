
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api";

import OTPInput from "./OTPInput";
import ResendOTP from "./ResendOTP";

interface VerificationModalProps
{
    isOpen: boolean;
    email: string;
    onClose: () => void;
    onVerify: (code: string) => Promise<void>;
    onResend: () => Promise<void>;
    autoSendError?: string;
}

export default function VerificationModal(
    {
        isOpen,
        email,
        onClose,
        onVerify,
        onResend,
        autoSendError,
    }: VerificationModalProps) 
{
    const [code, setCode] = useState("");
    const [error, setError] = useState("");
    const [resendMessage, setResendMessage] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [isBlocked, setIsBlocked] = useState(false); // too many attempts (429)

    useEffect(() => {
        if (isOpen)
            {
                setCode("");
                setError("");
                setResendMessage("");
                setIsBlocked(false);
            }
        }, [isOpen, email]);

    if (!isOpen)
        return null;

    const handleVerify = async () => {
        if (isBlocked || isLoading)
            return;

        if (code.length !== 6)
        {
            setError("Please enter the 6-digit code.");
            return;
        }

        setError("");
        setResendMessage("");
        setIsLoading(true);

        try
        {
            await onVerify(code);
        } 
        catch (error)
        {
            if (error instanceof ApiError && error.status === 429)
                setIsBlocked(true);

            setError(
                error instanceof Error
                ? error.message
                : "Verification failed. Please try again."
            );
        }
        finally
        {
            setIsLoading(false);
        }
    };

    const handleResendSuccess = () => {
        setCode("");
        setError("");
        setResendMessage("A new verification code has been sent.");
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center
                bg-black/70 px-4 backdrop-blur-sm"
            onClick={() => {
                if (!isLoading)//eviter de fermer okina une verification.
                    onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="verification-title"
                className="relative w-full max-w-md rounded-2xl border 
                    border-border bg-modal p-6 text-text shadow-2xl"
                onClick={(event) => event.stopPropagation()}
            >
                <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                aria-label="Close verification modal"
                className="absolute right-4 top-4 text-text-muted hover:text-text 
                    disabled:opacity-50"
                >
                    ✕
                </button>

                <div className="flex flex-col gap-6 text-center">
                    <div>
                        <h2
                        id="verification-title"
                        className="text-2xl font-bold"
                        >
                        Verify your email
                        </h2>

                        <p className="mt-2 text-sm text-text-muted">
                        Enter the 6-digit code sent to:
                        </p>

                        <p className="mt-1 font-medium text-text">
                        {email}
                        </p>
                    </div>

                        <OTPInput
                            value={code}
                            onChange={(value) => {
                                setCode(value);
                                if (!isBlocked)
                                    setError("");
                                setResendMessage("");
                                }}
                            disabled={isLoading}
                        />

                        {error && (
                            <p role="alert" className="text-sm text-danger-text">
                            {error}
                            </p>
                        )}

                        {resendMessage && (
                            <p role="status" className="text-sm text-success">
                            {resendMessage}
                            </p>
                        )}

                        {!error && autoSendError && (
                            <p role="alert" className="text-sm text-danger-text">
                                {autoSendError}
                            </p>
                        )}
                        <ResendOTP
                            onResend={onResend}
                            onResendSuccess={handleResendSuccess}
                            onError={setError}
                            disabled={isLoading}
                        />

                        <button
                            type="button"
                            onClick={handleVerify}
                            disabled={isLoading || isBlocked}
                            className="w-full rounded-lg bg-primary px-4 py-3 font-semibold text-text transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isLoading ? "Verifying..." : "Verify"}
                        </button>
                </div>
            </div>
        </div>
    );
}
