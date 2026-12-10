import { useState, type ImgHTMLAttributes, type ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";

interface AvatarProps
{
    size?: "sm" | "md" | "lg";
    className?: string;
}

type AvatarImageProps = Pick<
    ImgHTMLAttributes<HTMLImageElement>,
    "alt" | "className" | "referrerPolicy"
> & { src: string; fallback: ReactNode };

export function AvatarImage({ fallback, ...imageProps }: AvatarImageProps) {
    const [hasError, setHasError] = useState(false);

    return hasError ? fallback : <img {...imageProps} onError={() => setHasError(true)} />;
}

export default function Avatar({
    size = "md",
    className = "",
}: AvatarProps)
{
    const { user } = useAuth();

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
    const fallback = (
        <div className="flex h-full w-full items-center justify-center bg-[#6b34ca] text-[13px] font-bold text-white">
            {formattedInitials}
        </div>
    );

    return (
        <div
            className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full ${sizeClasses[size]} ${className}`}
        >
            {user?.avatarUrl ? (
                <AvatarImage
                    key={user.avatarUrl}
                    src={user.avatarUrl}
                    alt={`${username}'s avatar`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                    fallback={fallback}
                />
            ) : fallback}
        </div>
    );
}
