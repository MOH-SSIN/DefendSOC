import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useWorkspace } from "@/hooks/useWorkspace";
import { getLogDetail } from "../services/logs.service";

export default function LogDetailsPage() {
    const { slug } = useWorkspace();
    const { logId } = useParams<{ logId: string }>();

    const { data: log, isPending, isError } = useQuery({
        queryKey: ["log-detail", slug, logId],
        queryFn: () => getLogDetail(slug, Number(logId)),
        enabled: !!logId,
    });

    if (isError) return <div className="p-6 text-red-400">Log not found</div>;
    if (isPending || !log) return <div className="p-6 text-[#9aa0c3]">Loading…</div>;

    return (
        <div className="w-full pt-8">
            <Link
                to={`/workspaces/${slug}/logs`}
                className="inline-flex items-center gap-2 text-sm text-[#6b73a8] hover:text-white mb-4"
            >
                <ArrowLeft size={16} /> Back to logs
            </Link>

            <h1 className="text-2xl font-bold text-white mb-6">Log #{log.id}</h1>

            <div className="
                rounded-2xl border border-white/[0.08] p-6
                bg-[linear-gradient(160deg,#ffffff08,#ffffff02),#0b0c24]
            ">
                <div className="grid grid-cols-[200px_1fr] gap-4 mb-6">
                    {([
                        ["Event ID", String(log.id)],
                        ["Timestamp", log.event_time ?? "—"],
                        ["Source", log.source ?? "—"],
                        ["Event Type", log.event_type ?? "—"],
                        ["Source IP", log.src_ip ?? "—"],
                        ["Dest IP", log.dst_ip ?? "—"],
                        ["User", log.username ?? "—"],
                        ["Decoder", log.decoder ?? "—"],
                        ["Location", log.location ?? "—"],
                    ] as const).map(([k, v]) => (
                        <div key={k} className="contents">
                            <span className="text-xs tracking-[0.14em] uppercase font-semibold text-[#6b73a8]">{k}</span>
                            <span className="text-sm text-[#e9ecff]">{v}</span>
                        </div>
                    ))}
                </div>

                <h2 className="text-xs tracking-[0.14em] uppercase font-semibold text-[#6b73a8] mb-2">Full Log</h2>
                <pre className="
                    p-4 rounded-xl bg-[#050514] border border-white/[0.08]
                    text-[#c4c9ec] overflow-auto whitespace-pre-wrap break-words
                    font-mono text-[12.5px]
                ">
                    {log.full_log ?? "No log data available"}
                </pre>
            </div>
        </div>
    );
}
