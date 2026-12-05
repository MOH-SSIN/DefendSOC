import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { LogEntry } from "../types/logs.types";

function formatTime(iso: string | null): { time: string; date: string } {
    if (!iso) return { time: "--:--:--", date: "--/--/----" };
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, "0");
    return {
        time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`,
        date: `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`,
    };
}

function timeAgo(iso: string | null): string {
    if (!iso) return "—";
    const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return `${s}s ago`;
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return `${Math.floor(s / 86400)}d ago`;
}

export default function LogRow({ log }: { log: LogEntry }) {
    const [expanded, setExpanded] = useState(false);
    const { time, date } = formatTime(log.event_time);

    const raw = {
        id: log.id,
        timestamp: log.event_time,
        source: log.source,
        event_type: log.event_type,
        src_ip: log.src_ip,
        dst_ip: log.dst_ip,
        username: log.username,
        decoder: log.decoder,
        location: log.location,
        message: log.full_log,
    };

    return (
        <>
            <tr
                className="cursor-pointer transition-colors hover:bg-white/[0.03] data-[expanded=true]:bg-primary/[0.06]"
                tabIndex={0}
                data-expanded={expanded}
                aria-expanded={expanded}
                onClick={() => setExpanded(!expanded)}
                onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setExpanded(!expanded);
                    }
                }}
            >
                <td className="px-[18px] py-[13px] border-b border-white/[0.05] font-mono text-[12.5px] text-text-soft whitespace-nowrap align-middle">
                    {time}
                    <small className="block text-[11.5px] text-text-faint">{date}</small>
                </td>

                <td className="px-[18px] py-[13px] border-b border-white/[0.05] font-mono text-sm font-semibold whitespace-nowrap align-middle">
                    {log.source ?? "—"}
                </td>

                {/* Type */}
                <td className="px-[18px] py-[13px] border-b border-white/[0.05] text-sm text-text-soft whitespace-nowrap align-middle">
                    {log.event_type ?? "—"}
                </td>

                {/* Message */}
                <td className="px-[18px] py-[13px] border-b border-white/[0.05] text-sm text-text-secondary max-w-[420px] overflow-hidden text-ellipsis whitespace-nowrap align-middle"
                    title={log.full_log ?? ""}
                >
                    {log.full_log ?? "—"}
                </td>

                <td className="px-[18px] py-[13px] border-b border-white/[0.05] align-middle">
                    <ChevronDown
                        size={16}
                        className={`text-text-faint transition-transform ${expanded ? "rotate-180" : ""}`}
                    />
                </td>
            </tr>

            {expanded && (
                <tr className="bg-expanded">
                    <td colSpan={5} className="p-0">
                        <div className="grid grid-cols-[260px_1fr] gap-6 p-5 max-[860px]:grid-cols-1">
                            {/* Key-value pairs */}
                            <div className="grid gap-[10px] content-start">
                                {([
                                    ["Event ID", String(log.id)],
                                    ["Timestamp", log.event_time ? new Date(log.event_time).toISOString() : "—"],
                                    ["Received", timeAgo(log.received_at)],
                                    ["Source", log.source ?? "—"],
                                    ["Source IP", log.src_ip ?? "—"],
                                    ["Dest IP", log.dst_ip ?? "—"],
                                    ["User", log.username ?? "—"],
                                    ["Decoder", log.decoder ?? "—"],
                                    ["Location", log.location ?? "—"],
                                ] as const).map(([k, v]) => (
                                    <div key={k} className="flex flex-col">
                                        <span className="text-[11px] tracking-[0.14em] uppercase font-semibold text-text-faint">
                                            {k}
                                        </span>
                                        <b className="text-[13.5px] font-medium text-text break-all">
                                            {v}
                                        </b>
                                    </div>
                                ))}
                            </div>

                            <pre className="
                                m-0 p-[14px_16px] rounded-xl bg-page
                                border border-white/[0.08] text-text-soft
                                overflow-auto max-h-[240px] whitespace-pre-wrap
                                break-words font-mono text-[12.5px]
                            ">
                                {JSON.stringify(raw, null, 2)}
                            </pre>
                        </div>
                    </td>
                </tr>
            )}
        </>
    );
}
