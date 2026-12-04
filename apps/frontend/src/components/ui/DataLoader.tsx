interface Props {
    message?: string;
    rows?: number;
}

export default function DataLoader({ message = "Loading data...", rows = 4 }: Props) {
    return (
        <div className="w-full pt-6">
            <div className="flex items-center gap-3 mb-6">
                <div className="relative h-9 w-9 flex items-center justify-center">
                    <div className="absolute inset-0 rounded-full border-2 border-[#3b82f6]/20" />
                    <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#3b82f6] animate-spin" />
                </div>
                <p className="text-sm font-medium text-[#9aa0c3] animate-pulse">{message}</p>
            </div>

            <div className="space-y-3">
                {Array.from({ length: rows }, (_, i) => (
                    <div
                        key={i}
                        className="rounded-xl bg-[#0a0b22] border border-white/[0.06] p-4 animate-pulse"
                        style={{ animationDelay: `${i * 100}ms` }}
                    >
                        <div className="flex items-center gap-4">
                            <div className="h-3 w-24 rounded-full bg-white/[0.06]" />
                            <div className="h-3 flex-1 rounded-full bg-white/[0.04]" />
                            <div className="h-3 w-16 rounded-full bg-white/[0.06]" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
