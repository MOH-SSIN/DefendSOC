import { useState, type ImgHTMLAttributes } from "react";
import { useAuth } from "@/hooks/useAuth";

interface AvatarProps
{
    size?: "sm" | "md" | "lg";
    className?: string;
}

type AvatarImageProps = Pick<
    ImgHTMLAttributes<HTMLImageElement>,
    "alt" | "className" | "referrerPolicy"
> & { src?: string | null };

export function AvatarImage({ src, ...imageProps }: AvatarImageProps) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const defaultSrc = `${import.meta.env.BASE_URL}default-avatar.jpg`;
    const avatarSrc = src?.trim() || defaultSrc;
    const resolvedSrc = failedSrc === avatarSrc ? defaultSrc : avatarSrc;

    return (
        <img
            {...imageProps}
            src={resolvedSrc}
            onError={() => {
                if (resolvedSrc !== defaultSrc) setFailedSrc(avatarSrc);
            }}
        />
    );
}

export default function Avatar({
    size = "md",
    className = "",
}: AvatarProps)
{
    const { user } = useAuth();

    const username = user?.username?.trim() ?? "";

    const sizeClasses = {
        sm: "h-8 w-8 text-xs",
        md: "h-10 w-10 text-sm",
        lg: "h-12 w-12 text-base",
    };

    return (
        <div
            className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full ${sizeClasses[size]} ${className}`}
        >
            <AvatarImage
                src={user?.avatarUrl}
                alt={username ? `${username}'s avatar` : "Default user avatar"}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
            />
        </div>
    );
}
