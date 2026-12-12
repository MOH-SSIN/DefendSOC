import { useState } from "react";

import OTPInput from "./OTPInput";
import ResendOTP from "./ResendOTP";
import { showToast } from "@/components/ui/toast";

interface VerificationModalProps
{
    isOpen: boolean;
    email: string;
    onClose: () => void;
    onVerify: (code: string) => Promise<void>;
    onResend: () => Promise<void>;
}

export default function VerificationModal({
    isOpen,
    email,
    onClose,
    onVerify,
    onResend,
}: VerificationModalProps)
{
    if (!isOpen)
        return null;

    return (
        <VerificationModalContent
            key={email}
            email={email}
            onClose={onClose}
            onVerify={onVerify}
            onResend={onResend}
        />
    );
}

function VerificationModalContent({
    email,
    onClose,
    onVerify,
    onResend,
}: Omit<VerificationModalProps, "isOpen">)
{
    const [code, setCode] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const handleVerify = async () => {
        if (isLoading)
            return;

        if (code.length !== 6)
        {
            showToast.error("Please enter the 6-digit code.");
            return;
        }

        setIsLoading(true);

        try
        {
            await onVerify(code);
        }
        catch (error)
        {
            showToast.error(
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
        showToast.success("A new verification code has been sent.");
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center
                bg-black/70 px-4 backdrop-blur-sm"
            onClick={() => {
                if (!isLoading)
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
                    className="absolute right-4 top-4 text-text-muted
                        hover:text-text disabled:opacity-50"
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
                        onChange={setCode}
                        disabled={isLoading}
                    />

                    <ResendOTP
                        onResend={onResend}
                        onResendSuccess={handleResendSuccess}
                        disabled={isLoading}
                    />

                    <button
                        type="button"
                        onClick={handleVerify}
                        disabled={isLoading}
                        className="w-full rounded-lg bg-primary px-4 py-3
                            font-semibold text-text transition-colors
                            hover:bg-primary-hover disabled:cursor-not-allowed
                            disabled:opacity-50"
                    >
                        {isLoading ? "Verifying..." : "Verify"}
                    </button>
                </div>
            </div>
        </div>
    );
}