import {
    useEffect,
    useRef,
    useState,
    type ChangeEvent
} from "react";

import Avatar from "@/components/ui/Avatar";

interface AvatarUploadProps
{
    onFileSelect: (file: File) => void;
    disabled?: boolean;
}

function AvatarUpload({
    onFileSelect,
    disabled = false,
}: AvatarUploadProps)
{
    const inputRef = useRef<HTMLInputElement>(null);

    const [error, setError] = useState("");

    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    useEffect(() => {
        return () => {
            if (previewUrl)
            {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    const handleFileChange = (
        event: ChangeEvent<HTMLInputElement>
    ) => {
        const file = event.target.files?.[0];

        if (!file)
            return;

        const allowedTypes = ["image/png", "image/jpeg"];

        if (!allowedTypes.includes(file.type)) {
            setError("Only PNG and JPG images are allowed.");
            event.target.value = "";
            return;
        }

        const maxSize = 2 * 1024 * 1024;

        if (file.size > maxSize) {
            setError("Image size must not exceed 2 MB.");
            event.target.value = "";
            return;
        }

        setError("");

        const temporaryUrl = URL.createObjectURL(file);
        setPreviewUrl(temporaryUrl);

        onFileSelect(file);

        event.target.value = "";
    };

    return (
        <div className="flex flex-col items-center gap-3">
            {/* Avatar actuel */}
            <div className="relative">
                {previewUrl ? (
                    <div className="relative h-[104px] w-[104px] shrink-0">
                        <div className="h-full w-full overflow-hidden rounded-full">
                            <img
                                src={previewUrl}
                                alt="Avatar preview"
                                className="h-full w-full object-cover"
                            />
                        </div>
                    </div>
                ) : (
                    <div className="relative h-[104px] w-[104px] shrink-0">
                        <div className="h-full w-full overflow-hidden rounded-full">
                            <Avatar
                                size="lg"
                                className="!h-full !w-full"
                            />
                        </div>
                    </div>
                )}

                {/* Bouton crayon */}
                <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    disabled={disabled}
                    aria-label="Change avatar"
                    className="absolute bottom-0 right-0 flex h-9 w-9
                        items-center justify-center rounded-full
                        border-2 border-[#111827] bg-primary
                        text-text transition-colors hover:bg-primary-hover
                        disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
                    </svg>
                </button>
            </div>

            {/* Input fichier caché */}
            <input
                ref={inputRef}
                type="file"
                accept="image/png,image/jpeg,.png,.jpg,.jpeg"
                onChange={handleFileChange}
                disabled={disabled}
                className="hidden"
            />

            <p className="text-xs text-text-muted">
                PNG or JPG · Max 2 MB
            </p>

            {/* Message d'erreur */}
            {error && (
                <p role="alert" className="text-center text-xs text-danger-text">
                    {error}
                </p>
            )}
        </div>
    );
}

export default AvatarUpload;