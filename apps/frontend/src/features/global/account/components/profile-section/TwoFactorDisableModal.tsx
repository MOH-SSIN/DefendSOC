import { createPortal } from "react-dom";
import { useEffect, useState, type FormEvent } from "react";

import { disableTwoFactor } from "@/features/auth/services/auth.service";

interface TwoFactorDisableModalProps
{
    isOpen: boolean;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

// Shared styles
const modalClass =
    "w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-[#ffffff14] bg-modal p-6 shadow-2xl";

const inputClass =
    "w-full rounded-lg border border-[#ffffff14] bg-[#050514] px-4 py-3 text-white outline-none transition-colors focus:border-blue-500 disabled:opacity-50";

const cancelButtonClass =
    "rounded-lg border border-[#ffffff14] px-4 py-3 text-sm font-medium text-[#e9ecff] transition-colors hover:bg-white/5 disabled:opacity-50";

const disableButtonClass =
    "rounded-lg bg-red-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50";

export default function TwoFactorDisableModal({
    isOpen,
    onClose,
    onSuccess,
}: TwoFactorDisableModalProps)
{
    const [code, setCode] = useState("");
    const [password, setPassword] = useState("");

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    // Reset fields when the modal opens
    useEffect(() => {
        if (isOpen) {
            setCode("");
            setPassword("");
            setError("");
        }
    }, [isOpen]);

    // Handle 2FA deactivation
    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!/^\d{6}$/.test(code)) {
            setError("Please enter a valid 6-digit code.");
            return;
        }

        setIsLoading(true);
        setError("");

        try
        {
            const response = await disableTwoFactor({
                code,
                ...(password ? { password } : {}),
            });

            // Notify parent after backend confirmation
            onSuccess(response.message);

            onClose();
        }
        catch (err)
        {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to disable two-factor authentication."
            );
        }
        finally
        {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">

            <div className={modalClass}>

                {/* Header */}
                <div className="mb-6 flex items-center justify-between gap-4">
                    <h2 className="text-xl font-semibold tracking-tight text-[#e9ecff]">
                        Disable Two-Factor Authentication
                    </h2>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isLoading}
                        aria-label="Close modal"
                        className="shrink-0 text-xl text-[#9aa0c3] transition-colors hover:text-white disabled:opacity-50"
                    >
                        ✕
                    </button>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="flex flex-col gap-5"
                >

                    <p className="text-sm leading-relaxed text-[#9aa0c3]">
                        Enter your authenticator code to disable
                        two-factor authentication.
                    </p>

                    {/* Verification Code */}
                    <div className="flex flex-col gap-2">
                        <label
                            htmlFor="disable-2fa-code"
                            className="text-sm font-medium text-[#e9ecff]"
                        >
                            Authentication Code
                        </label>

                        <input
                            id="disable-2fa-code"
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
                                setError("");
                            }}
                            placeholder="000000"
                            disabled={isLoading}
                            className={`${inputClass} text-center text-lg tracking-[0.4em]`}
                        />
                    </div>

                    {/* Optional Password */}
                    <div className="flex flex-col gap-2">
                        <label
                            htmlFor="disable-2fa-password"
                            className="text-sm font-medium text-[#e9ecff]"
                        >
                            Password (Optional)
                        </label>

                        <input
                            id="disable-2fa-password"
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(event) => {
                                setPassword(event.target.value);
                                setError("");
                            }}
                            placeholder="Enter your password"
                            disabled={isLoading}
                            className={inputClass}
                        />
                    </div>

                    {/* Error */}
                    {error && (
                        <p
                            role="alert"
                            className="text-sm text-red-400"
                        >
                            {error}
                        </p>
                    )}

                    {/* Actions */}
                    <div className="flex justify-end gap-3 border-t border-[#ffffff14] pt-5">

                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isLoading}
                            className={cancelButtonClass}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={isLoading || code.length !== 6}
                            className={disableButtonClass}
                        >
                            {isLoading ? "Disabling..." : "Disable 2FA"}
                        </button>

                    </div>

                </form>
            </div>
        </div>
        ,
        document.body
    );
}