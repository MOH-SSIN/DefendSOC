import { AlertTriangle, RefreshCw } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import Button from "./Button";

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
                bg-card border border-danger/20
                p-8 text-center
            ">
                <div className="
                    mx-auto mb-4 h-14 w-14 rounded-full
                    bg-danger/10 border border-danger/20
                    flex items-center justify-center
                ">
                    <AlertTriangle size={26} className="text-danger-text" strokeWidth={1.5} aria-hidden="true" />
                </div>

                <h3 className="text-lg font-semibold text-text mb-2">{title}</h3>
                <p className="text-sm text-text-muted leading-relaxed mb-6">{message}</p>

                <div className="flex flex-col items-center gap-3">
                    <Button
                        onClick={handleRetry}
                        className="px-5 py-2.5"
                    >
                        <RefreshCw size={15} strokeWidth={2} aria-hidden="true" />
                        Retry
                    </Button>
                    <span className="text-xs text-text-muted">
                        Auto-retries in 15 seconds
                    </span>
                </div>
            </div>
        </div>
    );
}
