import { createPortal } from "react-dom";
import { useEffect, useState } from "react";

import {
    enableTwoFactor,
    verifyTwoFactorSetup,
} from "@/features/auth/services/auth.service";
import { showToast } from "@/components/ui/toast";

interface TwoFactorSetupModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

// les styles partager
const modalClass =
    "relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-modal p-6 shadow-2xl";

const inputClass =
    "w-full rounded-lg border border-[#ffffff14] bg-[#050514] px-4 py-3 text-text outline-none transition-colors focus:border-primary disabled:opacity-50";

const primaryButtonClass =
    "w-full rounded-lg bg-primary px-5 py-3 font-semibold text-text transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButtonClass =
    "w-full rounded-lg border border-border px-4 py-3 font-medium text-text transition-colors hover:bg-white/5";

export default function TwoFactorSetupModal({
    isOpen,
    onClose,
    onSuccess,
}: TwoFactorSetupModalProps) {
    const [qrCode, setQrCode] = useState<string | null>(null);
    const [code, setCode] = useState("");
    const [backupCodes, setBackupCodes] = useState<string[]>([]);

    const [isLoading, setIsLoading] = useState(false);
    const [isCopied, setIsCopied] = useState(false);

    const [step, setStep] = useState<"setup" | "backup">("setup");

    // Generate QR Code when the modal opens
    useEffect(() => {
        if (!isOpen) return;

        let cancelled = false;

        setStep("setup");
        setCode("");
        setQrCode(null);
        setBackupCodes([]);
        setIsCopied(false);
        setIsLoading(true);

        enableTwoFactor()
            .then((response) => {
                if (cancelled) return;
                setQrCode(response.qrCode);
            })
            .catch((err) => {
                if (cancelled) return;

                showToast.error(
                    err instanceof Error
                        ? err.message
                        : "Failed to generate QR Code."
                );
            })
            .finally(() => {
                if (!cancelled) {
                    setIsLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [isOpen]);

    // Verify the 2FA setup code
    const handleVerify = async () => {
        if (code.length !== 6)
        {
            showToast.error("Please enter a valid 6-digit code.");
            return;
        }

        setIsLoading(true);

        try
        {
            const response = await verifyTwoFactorSetup({ code });

            setBackupCodes(response.backupCodes);
            setStep("backup");

            onSuccess();
        }
        catch (err)
        {
            showToast.error(
                err instanceof Error
                    ? err.message
                    : "Invalid verification code."
            );
        }
        finally
        {
            setIsLoading(false);
        }
    };

    // Copy all backup codes
    const handleCopyCodes = async () => {
        try
        {
            await navigator.clipboard.writeText(
                backupCodes.join("\n")
            );

            setIsCopied(true);
            showToast.success("Backup codes copied.");
        }
        catch
        {
            showToast.error("Unable to copy codes. Please copy them manually.");
        }
    };

    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className={modalClass}>

                {/* Header */}
                <div className="mb-6 flex items-center justify-between gap-4">
                    <h2 className="text-xl font-semibold tracking-tight text-text">
                        {step === "setup"
                            ? "Set up Two-Factor Authentication"
                            : "Your Backup Codes"}
                    </h2>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close modal"
                        className="shrink-0 text-xl text-text-muted transition-colors hover:text-text"
                    >
                        ✕
                    </button>
                </div>

                {step === "setup" ? (
                    <div className="flex flex-col items-center gap-5">

                        {/* QR Code */}
                        <p className="text-center text-sm text-text-muted">
                            Scan this QR Code with your authenticator app.
                        </p>

                        {isLoading && !qrCode ? (
                            <p className="text-sm text-text-muted">
                                Generating QR Code...
                            </p>
                        ) : qrCode ? (
                            <div className="rounded-xl bg-white p-3">
                                <img
                                    src={qrCode}
                                    alt="2FA QR Code"
                                    className="h-48 w-48 object-contain"
                                />
                            </div>
                        ) : null}

                        {/* Verification Code */}
                        <div className="w-full">
                            <label
                                htmlFor="two-factor-code"
                                className="mb-2 block text-sm font-medium text-text"
                            >
                                Verification Code
                            </label>

                            <input
                                id="two-factor-code"
                                type="text"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                maxLength={6}
                                value={code}
                                onChange={(event) => {
                                    setCode(
                                        event.target.value
                                            .replace(/\D/g, "")
                                            .slice(0, 6)
                                    );
                                }}
                                placeholder="000000"
                                disabled={isLoading || !qrCode}
                                className={`${inputClass} text-center text-lg tracking-[0.4em]`}
                            />
                        </div>

                        {/* Verify Button */}
                        <button
                            type="button"
                            onClick={handleVerify}
                            disabled={isLoading || code.length !== 6 || !qrCode}
                            className={primaryButtonClass}
                        >
                            {isLoading ? "Please wait..." : "Verify and Enable"}
                        </button>
                    </div>
                ) : (
                    <div className="flex flex-col gap-5">

                        {/* Backup Codes */}
                        <p className="text-sm leading-relaxed text-text-muted">
                            Two-factor authentication is now enabled.
                            Save these backup codes somewhere safe.
                            Each code can only be used once.
                        </p>

                        {/* Codes Grid */}
                        <div className="grid grid-cols-2 gap-3">
                            {backupCodes.map((backupCode, index) => (
                                <div
                                    key={index}
                                    className="rounded-lg border border-border bg-page px-3 py-3 text-center font-mono text-sm text-text"
                                >
                                    {backupCode}
                                </div>
                            ))}
                        </div>

                        {/* Copy Button */}
                        <button
                            type="button"
                            onClick={handleCopyCodes}
                            className={secondaryButtonClass}
                        >
                            {isCopied
                                ? "Copied successfully!"
                                : "Copy all backup codes"}
                        </button>

                        <p className="text-xs leading-relaxed text-warning">
                            Important: These codes are shown only once.
                            Make sure to save them before closing.
                        </p>

                        {/* Done Button */}
                        <button
                            type="button"
                            onClick={onClose}
                            className={primaryButtonClass}
                        >
                            Done
                        </button>
                    </div>
                )}
            </div>
        </div>
        ,
        document.body
    );
}