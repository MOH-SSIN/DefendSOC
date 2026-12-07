
import { useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { showToast } from "@/components/ui/toast";

import {
    changeEmail,
    verifyEmailChange,
} from "../../services/account.service";

export default function ChangeEmailSection()
{
    const { user, setUser } = useAuth();

    const [currentPassword, setCurrentPassword] = useState("");
    const [newEmail, setNewEmail] = useState("");
    const [otpCode, setOtpCode] = useState("");

    const [showPassword, setShowPassword] = useState(false);
    const [step, setStep] = useState<"request" | "verify">("request");
    const [isLoading, setIsLoading] = useState(false);

    // Request email change
    const handleRequest = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const trimmedEmail = newEmail.trim();

        if (!trimmedEmail || !currentPassword)
        {
            showToast.error("Please fill in all fields.");
            return;
        }

        if (trimmedEmail.toLowerCase() === user?.email.toLowerCase())
        {
            showToast.error("This is already your current email.");
            return;
        }

        setIsLoading(true);

        try
        {
            const response = await changeEmail({
                currentPassword,
                newEmail: trimmedEmail,
            });

            setNewEmail(trimmedEmail);
            setStep("verify");

            showToast.success(response.message);
        }
        catch (error)
        {
            showToast.error(
                error instanceof Error
                    ? error.message
                    : "Failed to request email change."
            );
        }
        finally
        {
            setIsLoading(false);
        }
    };

    // Verify new email
    const handleVerify = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!/^\d{6}$/.test(otpCode))
        {
            showToast.error("Please enter a valid 6-digit code.");
            return;
        }

        setIsLoading(true);

        try {
            const response = await verifyEmailChange({
                newEmail,
                otpCode,
            });

            if (user)
            {
                setUser({
                    ...user,
                    email: newEmail,
                });
            }

            showToast.success(response.message);

            setCurrentPassword("");
            setNewEmail("");
            setOtpCode("");
            setStep("request");
        }
        catch (error)
        {
            showToast.error(
                error instanceof Error
                    ? error.message
                    : "Failed to verify new email."
            );
        }
        finally
        {
            setIsLoading(false);
        }
    };

    const inputClass =
        "h-[50px] w-full rounded-[10px] border border-[#ffffff14] bg-[#050514] px-4 text-sm text-text outline-none transition-colors placeholder:text-text-faint focus:border-primary disabled:opacity-50";

    const buttonClass =
        "rounded-[11px] bg-primary px-7 py-3 text-sm font-semibold text-text transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50";

    return (
        <>
            {step === "request" ? (
                <form onSubmit={handleRequest} className="flex flex-col gap-5">

                    {/* Current Password */}
                    <div className="flex flex-col gap-2">
                        <label
                            htmlFor="email-current-password"
                            className="text-sm font-medium text-text"
                        >
                            Current Password
                        </label>

                        <div className="relative">
                            <input
                                id="email-current-password"
                                type={showPassword ? "text" : "password"}
                                autoComplete="current-password"
                                value={currentPassword}
                                maxLength={64}
                                onChange={(event) =>
                                    setCurrentPassword(event.target.value)
                                }
                                placeholder="Enter your current password"
                                disabled={isLoading}
                                required
                                className={`${inputClass} pr-12`}
                            />

                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={
                                    showPassword ? "Hide password" : "Show password"
                                }
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted transition-colors hover:text-text"
                            >
                                {showPassword
                                    ? <EyeOff size={18} />
                                    : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    {/* New Email */}
                    <div className="flex flex-col gap-2">
                        <label
                            htmlFor="new-email"
                            className="text-sm font-medium text-text"
                        >
                            New Email
                        </label>

                        <input
                            id="new-email"
                            type="email"
                            maxLength={254}
                            autoComplete="email"
                            value={newEmail}
                            onChange={(event) => setNewEmail(event.target.value)}
                            placeholder="Enter your new email"
                            disabled={isLoading}
                            required
                            className={inputClass}
                        />
                    </div>

                    {/* Submit */}
                    <div className="flex justify-end border-t border-border pt-[22px]">
                        <button
                            type="submit"
                            disabled={isLoading}
                            className={buttonClass}
                        >
                            {isLoading ? "Sending..." : "Update Email"}
                        </button>
                    </div>
                </form>
            ) : (
                <div className="flex flex-col gap-5">

                    {/* Instructions */}
                    <p className="text-sm leading-relaxed text-text-muted">
                        Enter the verification code sent to your new email address:
                        <span className="mt-1 block break-all font-semibold text-text">
                            {newEmail}
                        </span>
                    </p>

            {/* OTP Form */}
                    <form
                        id="verify-email-form"
                        onSubmit={handleVerify}
                        className="flex flex-col gap-5"
                    >
                        <div className="flex flex-col gap-2">
                            <label
                                htmlFor="email-otp"
                                className="text-sm font-medium text-text"
                            >
                                Verification Code
                            </label>

                            <input
                                id="email-otp"
                                type="text"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                maxLength={6}
                                value={otpCode}
                                onChange={(event) =>
                                    setOtpCode(
                                        event.target.value.replace(/\D/g, "").slice(0, 6)
                                    )
                                }
                                placeholder="000000"
                                disabled={isLoading}
                                className={`${inputClass} text-center text-lg tracking-[0.4em]`}
                            />
                        </div>
                    </form>

                    {/* Actions */}
                    <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-[22px]">

                        {/* Back - outside the form */}
                        <button
                            type="button"
                            onClick={() => {
                                setStep("request");
                                setOtpCode("");
                            }}
                            disabled={isLoading}
                            className="rounded-lg border border-border px-4 py-3 text-sm font-medium text-text transition-colors hover:bg-white/5 disabled:opacity-50"
                        >
                            Back
                        </button>

                        <button
                            type="submit"
                            form="verify-email-form"
                            disabled={isLoading || otpCode.length !== 6}
                            className={buttonClass}
                        >
                            {isLoading ? "Verifying..." : "Verify Email"}
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}
