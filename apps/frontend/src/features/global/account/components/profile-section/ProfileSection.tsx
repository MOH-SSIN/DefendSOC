import { useEffect, useState, type FormEvent } from "react";

import { useAuth } from "@/hooks/useAuth";
import { showToast } from "@/components/ui/toast";

import { updateProfile } from "../../services/account.service";

import AvatarUpload from "./AvatarUpload";
import TwoFactorToggle from "./TwoFactorToggle";
import TwoFactorSetupModal from "./TwoFactorSetupModal";
import TwoFactorDisableModal from "./TwoFactorDisableModal";

export default function ProfileSection()
{
    const { user, setUser } = useAuth();

    const [username, setUsername] = useState(user?.username ?? "");
    const [bio, setBio] = useState(user?.bio ?? "");

    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [avatarKey, setAvatarKey] = useState(0);

    // 2FA modals
    const [isSetupModalOpen, setIsSetupModalOpen] = useState(false);
    const [isDisableModalOpen, setIsDisableModalOpen] = useState(false);

    // Synchroniser les champs avec les informations utilisateur
    useEffect(() => {
        setUsername(user?.username ?? "");
        setBio(user?.bio ?? "");
    }, [user?.username, user?.bio]);

    if (!user) return null;

    // Save Profile
    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const trimmedUsername = username.trim();
        const trimmedBio = bio.trim();

        if (trimmedUsername.length < 3)
        {
            setError("Username must contain at least 3 characters.");
            return;
        }

        if (trimmedUsername.length > 20)
        {
            setError("Username cannot exceed 20 characters.");
            return;
        }

        if (trimmedBio.length > 150)
        {
            setError("Bio cannot exceed 150 characters.");
            return;
        }

        setError("");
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
                        onEnable={() => setIsSetupModalOpen(true)}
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
                                className="text-sm font-medium text-[#e9ecff]"
                            >
                                Username
                            </label>

                            <input
                                id="username"
                                type="text"
                                value={username}
                                onChange={(event) => {
                                    setUsername(event.target.value);
                                    setError("");
                                }}
                                maxLength={20}
                                disabled={isLoading}
                                className="h-[50px] w-full rounded-[10px]
                                    border border-[#ffffff14] bg-[#050514]
                                    px-4 text-sm text-[#e9ecff] outline-none
                                    transition-colors placeholder:text-[#777fA8]
                                    focus:border-[#3b82f6]
                                    disabled:cursor-not-allowed
                                    disabled:opacity-50"
                            />
                        </div>

                        {/* Bio */}
                        <div className="flex flex-col gap-2">
                            <label
                                htmlFor="bio"
                                className="text-sm font-medium text-[#e9ecff]"
                            >
                                Bio
                            </label>

                            <textarea
                                id="bio"
                                value={bio}
                                onChange={(event) => setBio(event.target.value)}
                                maxLength={150}
                                rows={4}
                                disabled={isLoading}
                                placeholder="Tell us about yourself..."
                                className="h-[120px] w-full resize-none
                                    rounded-[10px] border border-[#ffffff14]
                                    bg-[#050514] px-4 py-[13px] text-sm
                                    text-[#e9ecff] outline-none
                                    transition-colors
                                    placeholder:text-[#777fA8]
                                    focus:border-[#3b82f6]
                                    disabled:cursor-not-allowed
                                    disabled:opacity-50"
                            />

                            <p className="text-right text-xs text-[#9aa0c3]">
                                {bio.length}/150
                            </p>
                        </div>

                    </div>
                </div>

                {/* Error */}
                {error && (
                    <p role="alert" className="text-sm text-red-400">
                        {error}
                    </p>
                )}

                {/* Save Profile */}
                <div className="flex justify-end border-t border-[#ffffff14] pt-[22px]">
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="rounded-[11px] bg-blue-600 px-7 py-3
                            text-sm font-semibold text-white
                            transition-colors hover:bg-blue-500
                            disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isLoading ? "Saving..." : "Save Profile"}
                    </button>
                </div>

            </form>

            {/* 2FA Setup Modal */}
            <TwoFactorSetupModal
                isOpen={isSetupModalOpen}
                onClose={() => setIsSetupModalOpen(false)}
                onSuccess={handleTwoFactorEnabled}
            />

            {/* 2FA Disable Modal */}
            <TwoFactorDisableModal
                isOpen={isDisableModalOpen}
                onClose={() => setIsDisableModalOpen(false)}
                onSuccess={handleTwoFactorDisabled}
            />
        </>
    );
}