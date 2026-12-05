import { useEffect, useState, type FormEvent } from "react";

import OTPInput from "./OTPInput";

interface TwoFactorModalProps
{
    isOpen: boolean;
    onClose: () => void;
    onVerify: (code: string) => Promise<void>;
}

export default function TwoFactorModal({
    isOpen,
    onClose,
    onVerify,
}: TwoFactorModalProps)
{
    const [code, setCode] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    // Réinitialiser le formulaire à chaque ouverture
    useEffect(() => {
        if (isOpen) {
            setCode("");
            setError("");
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleVerify = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (code.length !== 6)
        {
            setError("Please enter the 6-digit code.");
            return;
        }

        setError("");
        setIsLoading(true);

        try
        {
            await onVerify(code);
        }
        catch (error)
        {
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

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center
                bg-black/70 px-4 backdrop-blur-sm"
            onClick={() => {
                if (!isLoading) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="two-factor-title"
                className="relative w-full max-w-md rounded-2xl border
                    border-border bg-modal p-6 text-text shadow-2xl"
                onClick={(event) => event.stopPropagation()}
            >
                <button
                    type="button"
                    onClick={onClose}
                    disabled={isLoading}
                    aria-label="Close two-factor verification"
                    className="absolute right-4 top-4 text-text-muted
                        hover:text-text disabled:opacity-50"
                >
                    ✕
                </button>

                <form
                    onSubmit={handleVerify}
                    className="flex flex-col gap-6 text-center"
                >
                    <div>
                        <h2
                            id="two-factor-title"
                            className="text-2xl font-bold"
                        >
                            Two-Factor Authentication
                        </h2>

                        <p className="mt-2 text-sm text-text-muted">
                            Enter the 6-digit code from your authenticator app.
                        </p>
                    </div>

                    <OTPInput
                        value={code}
                        onChange={(value) => {
                            setCode(value);
                            setError("");
                        }}
                        disabled={isLoading}
                    />

                    {error && (
                        <p role="alert" className="text-sm text-danger-text">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={isLoading || code.length !== 6}
                        className="w-full rounded-lg bg-primary px-4 py-3
                            font-semibold text-text transition-colors
                            hover:bg-primary-hover disabled:cursor-not-allowed
                            disabled:opacity-50"
                    >
                        {isLoading ? "Verifying..." : "Verify"}
                    </button>
                </form>
            </div>
        </div>
    );
}