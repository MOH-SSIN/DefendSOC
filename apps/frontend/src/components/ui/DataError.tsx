import { AlertTriangle, RefreshCw } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

interface Props {
    title?: string;
    message?: string;
    queryKey?: unknown[];
}

export default function DataError({
    title = "Failed to load data",
    message = "Something went wrong while fetching data. This could be a network issue or the server might be temporarily unavailable.",
    queryKey,
}: Props) {
    const queryClient = useQueryClient();

    const handleRetry = () => {
        if (queryKey) {
            queryClient.invalidateQueries({ queryKey });
        } else {
            queryClient.invalidateQueries();
        }
    };

    return (
        <div className="w-full pt-6 flex justify-center">
            <div className="
                max-w-md w-full rounded-2xl
                bg-[#0a0b22] border border-red-500/20
                p-8 text-center
            ">
                <div className="
                    mx-auto mb-4 h-14 w-14 rounded-full
                    bg-red-500/10 border border-red-500/20
                    flex items-center justify-center
                ">
                    <AlertTriangle size={26} className="text-red-400" strokeWidth={1.5} />
                </div>

                <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
                <p className="text-sm text-[#9aa0c3] leading-relaxed mb-6">{message}</p>

                <div className="flex flex-col items-center gap-3">
                    <button
                        type="button"
                        onClick={handleRetry}
                        className="
                            inline-flex items-center gap-2 px-5 py-2.5
                            rounded-xl text-sm font-semibold
                            bg-[#3b82f6] text-white
                            hover:bg-[#2563eb] transition-colors
                        "
                    >
                        <RefreshCw size={15} strokeWidth={2} />
                        Retry
                    </button>
                    <span className="text-xs text-[#6b73a8]">
                        Auto-retries in 30 seconds
                    </span>
                </div>
            </div>
        </div>
    );
}
