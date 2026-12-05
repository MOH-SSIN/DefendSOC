interface Props {
    message?: string;
    rows?: number;
}

export default function DataLoader({ message = "Loading data...", rows = 4 }: Props) {
    return (
        <div className="w-full pt-6">
            <div className="flex items-center gap-3 mb-6">
                <div className="relative h-9 w-9 flex items-center justify-center">
                    <div className="absolute inset-0 rounded-full border-2 border-primary/20" />
                    <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-primary motion-safe:animate-spin" />
                </div>
                <p className="text-sm font-medium text-text-muted">{message}</p>
            </div>

            <div className="space-y-3">
                {Array.from({ length: rows }, (_, i) => (
                    <div
                        key={i}
                        className="rounded-xl border border-border bg-card p-4 motion-safe:animate-pulse"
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
