import { useState, type FormEvent } from "react";

import { useAuth } from "@/hooks/useAuth";
import { showToast } from "@/components/ui/toast";
import { enableTwoFactor } from "@/features/auth/services/auth.service";
import { getUsernameError } from "@/features/auth/validation";

import { updateProfile } from "../../services/account.service";

import AvatarUpload from "./AvatarUpload";
import TwoFactorToggle from "./TwoFactorToggle";
import TwoFactorSetupModal from "./TwoFactorSetupModal";
import TwoFactorDisableModal from "./TwoFactorDisableModal";

export default function ProfileSection()
{
    const { user, setUser } = useAuth();

    const savedUsername = user?.username ?? "";
    const savedBio = user?.bio ?? "";
    const [draft, setDraft] = useState({
        savedUsername,
        savedBio,
        username: savedUsername,
        bio: savedBio,
    });

    const [isLoading, setIsLoading] = useState(false);

    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [avatarKey, setAvatarKey] = useState(0);

    // 2FA modals
    const [setupRequest, setSetupRequest] = useState<Promise<string | Error> | null>(null);
    const [isDisableModalOpen, setIsDisableModalOpen] = useState(false);

    if (draft.savedUsername !== savedUsername || draft.savedBio !== savedBio) {
        setDraft({ savedUsername, savedBio, username: savedUsername, bio: savedBio });
    }

    if (!user) return null;
    const { username, bio } = draft;

    // Save Profile
    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const trimmedUsername = username.trim();
        const trimmedBio = bio.trim();

        const usernameError = getUsernameError(trimmedUsername);
        if (usernameError)
        {
            showToast.error(usernameError);
            return;
        }

        setIsLoading(true);

        try
        {
            const updatedUser = await updateProfile(
                {
                    username: trimmedUsername,
                    bio: trimmedBio,
                },
                avatarFile ?? undefined,
            );

            setUser(updatedUser);
            setAvatarFile(null);
            setAvatarKey((previous) => previous + 1);

            showToast.success("Profile updated successfully.");
        }
        catch (error)
        {
            showToast.error(
                error instanceof Error
                    ? error.message
                    : "Failed to update profile."
            );
        }
        finally
        {
            setIsLoading(false);
        }
    };

    const handleStartTwoFactorSetup = () => {
        const request = enableTwoFactor().then(
            (response) => response.qrCode,
            (error: unknown) => error instanceof Error
                ? error
                : new Error("Failed to generate QR Code."),
        );
        setSetupRequest(request);
    };

    // 2FA activation successful
    const handleTwoFactorEnabled = () => {
        setUser({
            ...user,
            isTwoFactorEnabled: true,
        });

        showToast.success(
            "Two-factor authentication enabled successfully."
        );
    };

    // 2FA deactivation successful
    const handleTwoFactorDisabled = (message: string) => {
        setUser({
            ...user,
            isTwoFactorEnabled: false,
        });

        showToast.success(message);
    };

    return (
        <>
            <form onSubmit={handleSubmit} className="flex flex-col gap-6">

                {/* Two-Factor Authentication */}
                <div className="flex justify-end">
                    <TwoFactorToggle
                        isEnabled={user.isTwoFactorEnabled}
                        onEnable={handleStartTwoFactorSetup}
                        onDisable={() => setIsDisableModalOpen(true)}
                        disabled={isLoading}
                    />
                </div>

                {/* Profile Content */}
                <div className="flex flex-col items-start gap-7 md:flex-row md:gap-[30px]">

                    {/* Avatar */}
                    <div className="shrink-0">
                        <AvatarUpload
                            key={avatarKey}
                            onFileSelect={(file) => setAvatarFile(file)}
                            disabled={isLoading}
                        />
                    </div>

                    {/* Profile Fields */}
                    <div className="flex min-w-0 flex-1 flex-col gap-5">

                        {/* Username */}
                        <div className="flex flex-col gap-2">
                            <label
                                htmlFor="username"
                                className="text-sm font-medium text-text"
                            >
                                Username
                            </label>

                            <input
                                id="username"
                                type="text"
                                value={username}
                                required
                                minLength={3}
                                onChange={(event) => {
                                    setDraft({ ...draft, username: event.target.value });
                                }}
                                maxLength={20}
                                disabled={isLoading}
                                className="h-[50px] w-full rounded-[10px]
                                    border border-[#ffffff14] bg-[#050514]
                                    px-4 text-sm text-text outline-none
                                    transition-colors placeholder:text-text-faint
                                    focus:border-[#3b82f6]
                                    disabled:cursor-not-allowed
                                    disabled:opacity-50"
                            />
                        </div>

                        {/* Bio */}
                        <div className="flex flex-col gap-2">
                            <label
                                htmlFor="bio"
                                className="text-sm font-medium text-text"
                            >
                                Bio
                            </label>

                            <textarea
                                id="bio"
                                value={bio}
                                onChange={(event) => setDraft({ ...draft, bio: event.target.value })}
                                maxLength={150}
                                rows={4}
                                disabled={isLoading}
                                placeholder="Tell us about yourself..."
                                className="h-[120px] w-full resize-none
                                    rounded-[10px] border border-[#ffffff14]
                                    bg-[#050514] px-4 py-[13px] text-sm
                                    text-text outline-none
                                    transition-colors
                                    placeholder:text-text-faint
                                    focus:border-[#3b82f6]
                                    disabled:cursor-not-allowed
                                    disabled:opacity-50"
                            />

                            <p className="text-right text-xs text-text-muted">
                                {bio.length}/150
                            </p>
                        </div>

                    </div>
                </div>

                {/* Save Profile */}
                <div className="flex justify-end border-t border-border pt-[22px]">
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="rounded-[11px] bg-primary px-7 py-3
                            text-sm font-semibold text-text
                            transition-colors hover:bg-primary-hover
                            disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isLoading ? "Saving..." : "Save Profile"}
                    </button>
                </div>

            </form>

            {/* 2FA Setup Modal */}
            {setupRequest && (
                <TwoFactorSetupModal
                    qrCodeRequest={setupRequest}
                    onClose={() => setSetupRequest(null)}
                    onSuccess={handleTwoFactorEnabled}
                />
            )}

            {/* 2FA Disable Modal */}
            {isDisableModalOpen && (
                <TwoFactorDisableModal
                    onClose={() => setIsDisableModalOpen(false)}
                    onSuccess={handleTwoFactorDisabled}
                />
            )}
        </>
    );
}
