import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";

interface AvatarProps
{
    size?: "sm" | "md" | "lg";
    className?: string;
}

export default function Avatar({
    size = "md",
    className = "",
}: AvatarProps)
{
    const { user } = useAuth();

    const [imageError, setImageError] = useState(false);

    useEffect(() => {
        setImageError(false);
    }, [user?.avatarUrl]);

    const username = user?.username?.trim() ?? "";
    const initials = username.slice(0, 2);

    const formattedInitials = initials
        ? initials.charAt(0).toUpperCase() +
          initials.charAt(1).toLowerCase()
        : "U";

    const sizeClasses = {
        sm: "h-8 w-8 text-xs",
        md: "h-10 w-10 text-sm",
        lg: "h-12 w-12 text-base",
    };

    return (
        <div
            className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full ${sizeClasses[size]} ${className}`}
        >
            {user?.avatarUrl && !imageError ? (
                <img
                    src={user.avatarUrl}
                    alt={`${username}'s avatar`}
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className="h-full w-full object-cover"
                />
            ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#60a5fa] to-[#6b34ca] text-[13px] font-bold text-white shadow-[0_6px_18px_#7c3aed66]">
                    {formattedInitials}
                </div>
            )}
        </div>
    );
}

/*
	Ajouter :
		referrerPolicy="no-referrer"
        onError={() => setImageError(true)}
*/