import { useMemo, useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Calendar, Download } from "lucide-react";
import { useWorkspace } from "@/hooks/useWorkspace";
import DataLoader from "@/components/ui/DataLoader";
import DataError from "@/components/ui/DataError";
import SetupCard from "../components/SetupCard";
import AlertsByTypeCard from "../components/AlertsByTypeCard";
import AlertTimelineCard from "../components/AlertTimelineCard";
import StatCard from "../components/StatCard";
import TriageCard from "../components/TriageCard";
import { getDashboardStats, getAlertTimeline } from "../services/dashboard.service";
import type { stats } from "../types/dashboard.types";

const REFETCH_INTERVAL_MS = 30_000;

const PALETTE = [
    "#60a5fa", "#f59e0b", "#f87171", "#a78bfa", "#34d399",
    "#fb923c", "#38bdf8", "#e879f9", "#fbbf24", "#f472b6",
    "#818cf8", "#6fd9bb", "#facc15", "#c084fc", "#22d3ee",
];

const RANGE_OPTIONS = [
    { label: "Last 24h", days: 1 },
    { label: "Last 7d", days: 7 },
    { label: "Last 14d", days: 14 },
    { label: "Last 30d", days: 30 },
    { label: "Last 90d", days: 90 },
    { label: "Custom", days: -1 },
];

function daysAgoISO(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString();
}

function nowISO(): string {
    return new Date().toISOString();
}

function toLocalDatetime(iso: string): string {
    if (!iso) return "";
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AlertGlobal() {
    const { members, slug, name } = useWorkspace();
    const role = members[0].role;

    const [rangeIdx, setRangeIdx] = useState(2);
    const [customFrom, setCustomFrom] = useState("");
    const [customTo, setCustomTo] = useState("");

    const isCustom = RANGE_OPTIONS[rangeIdx].days === -1;

    const { dateFrom, dateTo, timelineDays } = useMemo(() => {
        const days = RANGE_OPTIONS[rangeIdx].days;
        if (days === -1) {
            return {
                dateFrom: customFrom ? new Date(customFrom).toISOString() : undefined,
                dateTo: customTo ? new Date(customTo).toISOString() : undefined,
                timelineDays: 90,
            };
        }
        return {
            dateFrom: daysAgoISO(days),
            dateTo: nowISO(),
            timelineDays: days,
        };
    }, [rangeIdx, customFrom, customTo]);

    const { data, isError, isPending } = useQuery({
        queryKey: ["dashboard", slug, dateFrom, dateTo],
        queryFn: () => getDashboardStats(slug, dateFrom, dateTo),
        refetchInterval: REFETCH_INTERVAL_MS,
    });

    const { data: timelineData } = useQuery({
        queryKey: ["dashboard-timeline", slug, timelineDays, dateFrom, dateTo],
        queryFn: () => getAlertTimeline(slug, timelineDays, dateFrom, dateTo),
        refetchInterval: REFETCH_INTERVAL_MS,
    });

    const s = useMemo<stats | null>(() => {
        if (!data) return null;

        const types = data.alert_types.map((t: { name: string; count: number }, i: number) => ({
            name: t.name,
            count: t.count,
            color: PALETTE[i % PALETTE.length],
        }));

        return {
            total: data.total_alerts,
            awaiting: data.total_alerts - data.total_false_positive_alerts - data.total_investigating_alerts - data.total_resolved_alerts,
            fp: data.total_false_positive_alerts,
            inv: data.total_investigating_alerts,
            res: data.total_resolved_alerts,
            types,
        };
    }, [data]);

    const handleExportCSV = useCallback(() => {
        if (!s) return;
        const q = (v: string) => `"${v.replace(/"/g, '""')}"`;
        const header = "metric,value";
        const rows = [
            `Total alerts,${s.total}`,
            `Awaiting triage,${s.awaiting}`,
            `False positives,${s.fp}`,
            `Investigating,${s.inv}`,
            `Resolved,${s.res}`,
            "",
            "alert_type,count",
            ...s.types.map((t) => `${q(t.name)},${t.count}`),
        ];
        const csv = [header, ...rows].join("\n");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
        a.download = "defendsoc-dashboard.csv";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, [s]);

    if (isError) return <DataError title="Failed to load dashboard" message="Could not fetch dashboard statistics. The backend service might be unavailable or your session may have expired." queryKey={["dashboard", slug]} />;
    if (isPending || !s) return <DataLoader message="Loading dashboard..." rows={3} />;

    return (
        <div className="w-full pt-8">
            <p className="text-[13px] text-[#6b73a8]">{name} / Dashboard</p>

            <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                    <h1 className="mb-1.5 mt-1 text-[34px] font-bold leading-tight tracking-tight text-white">Dashboard</h1>
                    <p className="mb-6 text-[#9aa0c3]">Overview of the alerts collected from the machines connected to this workspace.</p>
                </div>

                <div className="flex items-center gap-3 mt-2 flex-wrap">
                    <div className="flex items-center rounded-[10px] border border-white/[0.08] bg-[#0a0b22] overflow-hidden">
                        {RANGE_OPTIONS.map((opt, i) => (
                            <button
                                key={opt.label}
                                type="button"
                                onClick={() => setRangeIdx(i)}
                                className={`px-3 py-[7px] text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                                    rangeIdx === i
                                        ? "bg-[#3b82f6]/20 text-[#8fb4ff]"
                                        : "text-[#6b73a8] hover:text-[#9aa0c3] hover:bg-white/[0.03]"
                                }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>

                    {isCustom && (
                        <div className="flex items-center gap-2">
                            <Calendar size={15} className="text-[#6b73a8]" strokeWidth={1.7} />
                            <input
                                type="datetime-local"
                                value={toLocalDatetime(customFrom)}
                                onChange={(e) => setCustomFrom(e.target.value)}
                                className="h-[34px] px-2.5 rounded-[8px] text-[12.5px] text-white bg-[#111336] border border-white/[0.08] focus:outline-none focus:border-[#3b82f6]/50 [color-scheme:dark]"
                            />
                            <span className="text-[12px] text-[#6b73a8]">–</span>
                            <input
                                type="datetime-local"
                                value={toLocalDatetime(customTo)}
                                onChange={(e) => setCustomTo(e.target.value)}
                                className="h-[34px] px-2.5 rounded-[8px] text-[12.5px] text-white bg-[#111336] border border-white/[0.08] focus:outline-none focus:border-[#3b82f6]/50 [color-scheme:dark]"
                            />
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={handleExportCSV}
                        className="inline-flex items-center gap-2 h-[34px] px-3.5 rounded-[8px] font-semibold text-[12.5px] text-[#bcd0ff] bg-[#3b82f6]/[0.12] border border-[#6d8cff]/[0.23] transition-colors hover:bg-[#3b82f6]/20 hover:border-[#6d8cff]/40 whitespace-nowrap"
                    >
                        <Download size={15} strokeWidth={1.7} />
                        Export CSV
                    </button>
                </div>
            </div>

            <section aria-label="Alert statistics" className="mb-8 grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-[18px]">
                <StatCard label="Total alerts" icon="alert" color="#3b82f6" value={s.total} hint="awaiting triage" />
                <StatCard label="False positives" icon="flag" color="#a78bfa" value={s.fp} hint="of all alerts" />
                <StatCard label="Investigating" icon="eye" color="#ffa62b" value={s.inv} hint="Currently being handled" />
                <StatCard label="Resolved" icon="ok" color="#6fd9bb" value={s.res} hint="of all alerts" />
            </section>

            {timelineData && timelineData.timeline.length > 0 && (
                <div className="mb-8">
                    <AlertTimelineCard timeline={timelineData.timeline} />
                </div>
            )}

            <div className="grid grid-cols-[minmax(0,1fr)_minmax(360px,30%)] items-stretch gap-8 max-[1020px]:grid-cols-1">
                <AlertsByTypeCard types={s.types} total={s.total} />
                <div className="flex flex-col justify-between gap-8">
                    <TriageCard stats={s} />
                    {role === "OWNER" ? <SetupCard /> : null}
                </div>
            </div>
        </div>
    );
}
