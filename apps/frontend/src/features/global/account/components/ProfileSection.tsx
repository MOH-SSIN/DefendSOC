import { useEffect, useState, type FormEvent } from "react";

import { useAuth } from "@/hooks/useAuth";
import { showToast } from "@/components/ui/toast";

import { updateProfile } from "../services/account.service";

import AvatarUpload from "./AvatarUpload";

export default function ProfileSection()
{
    const { user, setUser } = useAuth();

    const [username, setUsername] = useState(user?.username ?? "");
    const [bio, setBio] = useState(user?.bio ?? "");

    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const [avatarFile, setAvatarFile] = useState<File | null>(null);

    const [avatarKey, setAvatarKey] = useState(0);

    // Synchroniser les champs avec les informations utilisateur
    useEffect(() =>
        {
            setUsername(user?.username ?? "");
            setBio(user?.bio ?? "");
        }, [user?.username, user?.bio]);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) =>
        {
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
                setError("Username cannot exceed 20 characters.hhhhh");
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
                setAvatarFile(null);

                setAvatarKey((previous) => previous + 1);

                setUser(updatedUser);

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

    if (!user)
        return null;

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">

            {/* Avatar */}
            <AvatarUpload
                key={avatarKey}
                onFileSelect={(file) => setAvatarFile(file)}
                disabled={isLoading}
            />

            {/* Username */}
            <div className="flex flex-col gap-2">
                <label
                    htmlFor="username"
                    className="text-sm font-medium text-white"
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
                    className="w-full rounded-lg border border-gray-700
                        bg-gray-900 px-4 py-3 text-white outline-none
                        focus:border-blue-500 disabled:opacity-50"
                />
            </div>

            {/* Bio */}
            <div className="flex flex-col gap-2">
                <label
                    htmlFor="bio"
                    className="text-sm font-medium text-white"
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
                    className="w-full resize-none rounded-lg border
                        border-gray-700 bg-gray-900 px-4 py-3
                        text-white outline-none focus:border-blue-500
                        disabled:opacity-50"
                />

                <p className="text-right text-xs text-gray-500">
                    {bio.length}/150
                </p>
            </div>

            {/* Error */}
            {error && (
                <p role="alert" className="text-sm text-red-400">
                    {error}
                </p>
            )}

            {/* Save Profile */}
            <div className="flex justify-end">
                <button
                    type="submit"
                    disabled={isLoading}
                    className="rounded-lg bg-gradient-to-r
                        from-blue-600 to-purple-600 px-6 py-3
                        font-semibold text-white transition-opacity
                        hover:opacity-90 disabled:cursor-not-allowed
                        disabled:opacity-50"
                >
                    {isLoading ? "Saving..." : "Save Profile"}
                </button>
            </div>

        </form>
    );
}