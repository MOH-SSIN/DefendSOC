import { useState, type FormEvent } from "react";

import { showToast } from "@/components/ui/toast";
import { getPasswordError } from "@/features/auth/validation";

import { changePassword } from "../../services/account.service";

import { Eye, EyeOff } from "lucide-react";

export default function ChangePasswordSection()
{
    const [oldPassword, setOldPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [isLoading, setIsLoading] = useState(false);

    const [showOldPassword, setShowOldPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const passwordError = getPasswordError(newPassword);
        if (passwordError)
        {
            showToast.error(passwordError);
            return;
        }

        if (newPassword !== confirmPassword)
        {
            showToast.error("New passwords do not match.");
            return;
        }

        if (oldPassword === newPassword)
        {
            showToast.error("New password must be different.");
            return;
        }

        setIsLoading(true);

        try
        {
            const response = await changePassword({
                oldPassword,
                newPassword,
            });

            showToast.success(response.message);

            setOldPassword("");
            setNewPassword("");
            setConfirmPassword("");
        }
        catch (error)
        {
            showToast.error(
                error instanceof Error
                    ? error.message
                    : "Failed to change password."
            );
        }
        finally
        {
            setIsLoading(false);
        }
    };

return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">

        {/* Current Password */}
        <div className="flex flex-col gap-2">
            <label
                htmlFor="old-password"
                className="text-sm font-medium text-text"
            >
                Current Password
            </label>

            <div className="relative">
                <input
                    id="old-password"
                    type={showOldPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={oldPassword}
                    maxLength={64}
                    required
                    onChange={(event) => setOldPassword(event.target.value)}
                    placeholder="Enter your current password"
                    disabled={isLoading}
                    className="h-[50px] w-full rounded-[10px] border
                        border-[#ffffff14] bg-[#050514] px-4 pr-12 text-sm
                        text-text outline-none transition-colors
                        placeholder:text-text-faint focus:border-primary
                        disabled:opacity-50"
                />

                <button
                    type="button"
                    onClick={() => setShowOldPassword(!showOldPassword)}
                    disabled={isLoading}
                    aria-label={showOldPassword ? "Hide password" : "Show password"}
                    className="absolute right-4 top-1/2 -translate-y-1/2
                        text-text-muted transition-colors hover:text-text
                        disabled:opacity-50"
                >
                    {showOldPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
            </div>
        </div>

        {/* New Password */}
        <div className="flex flex-col gap-2">
            <label
                htmlFor="new-password"
                className="text-sm font-medium text-text"
            >
                New Password
            </label>

            <div className="relative">
                <input
                    id="new-password"
                    type={showNewPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={newPassword}
                    required
                    minLength={8}
                    maxLength={64}
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="Enter your new password"
                    disabled={isLoading}
                    className="h-[50px] w-full rounded-[10px] border
                        border-[#ffffff14] bg-[#050514] px-4 pr-12 text-sm
                        text-text outline-none transition-colors
                        placeholder:text-text-faint focus:border-primary
                        disabled:opacity-50"
                />

                <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    disabled={isLoading}
                    aria-label={showNewPassword ? "Hide password" : "Show password"}
                    className="absolute right-4 top-1/2 -translate-y-1/2
                        text-text-muted transition-colors hover:text-text
                        disabled:opacity-50"
                >
                    {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
            </div>
        </div>

        {/* Confirm Password */}
        <div className="flex flex-col gap-2">
            <label
                htmlFor="confirm-password"
                className="text-sm font-medium text-text"
            >
                Confirm New Password
            </label>

            <div className="relative">
                <input
                    id="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    required
                    minLength={8}
                    maxLength={64}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Confirm your new password"
                    disabled={isLoading}
                    className="h-[50px] w-full rounded-[10px] border
                        border-[#ffffff14] bg-[#050514] px-4 pr-12 text-sm
                        text-text outline-none transition-colors
                        placeholder:text-text-faint focus:border-primary
                        disabled:opacity-50"
                />

                <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    disabled={isLoading}
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    className="absolute right-4 top-1/2 -translate-y-1/2
                        text-text-muted transition-colors hover:text-text
                        disabled:opacity-50"
                >
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
            </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end border-t border-border pt-[22px]">
            <button
                type="submit"
                disabled={isLoading}
                className="rounded-[11px] bg-primary px-7 py-3
                    text-sm font-semibold text-text
                    transition-colors hover:bg-primary-hover
                    disabled:cursor-not-allowed disabled:opacity-50"
            >
                {isLoading ? "Updating..." : "Update Password"}
            </button>
        </div>

    </form>
);
}