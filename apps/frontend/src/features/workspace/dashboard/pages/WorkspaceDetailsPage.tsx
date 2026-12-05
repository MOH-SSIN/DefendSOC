import { useMemo, useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Calendar, Download, Shield } from "lucide-react";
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

const SEVERITY_OPTIONS = [
    { key: "critical", label: "Critical", cssVar: "--color-sev-critical" },
    { key: "high", label: "High", cssVar: "--color-sev-high" },
    { key: "medium", label: "Medium", cssVar: "--color-sev-medium" },
    { key: "low", label: "Low", cssVar: "--color-sev-low" },
] as const;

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
    const [severities, setSeverities] = useState<string[]>([]);
    const [sevOpen, setSevOpen] = useState(false);

    const toggleSeverity = useCallback((key: string) => {
        setSeverities((prev) =>
            prev.includes(key) ? prev.filter((s) => s !== key) : [...prev, key]
        );
    }, []);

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

    const sevParam = severities.length ? severities : undefined;

    const { data, isError, isPending } = useQuery({
        queryKey: ["dashboard", slug, dateFrom, dateTo, severities],
        queryFn: () => getDashboardStats(slug, dateFrom, dateTo, sevParam),
        refetchInterval: REFETCH_INTERVAL_MS,
    });

    const { data: timelineData } = useQuery({
        queryKey: ["dashboard-timeline", slug, timelineDays, dateFrom, dateTo, severities],
        queryFn: () => getAlertTimeline(slug, timelineDays, dateFrom, dateTo, sevParam),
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
            <p className="text-[13px] text-text-faint">{name} / Dashboard</p>

            <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                    <h1 className="mb-1.5 mt-1 text-[34px] font-bold leading-tight tracking-tight text-white">Dashboard</h1>
                    <p className="mb-6 text-text-muted">Overview of the alerts collected from the machines connected to this workspace.</p>
                </div>

                <div className="flex items-center gap-3 mt-2 flex-wrap">
                    <div className="flex items-center rounded-[10px] border border-white/[0.08] bg-card-alt overflow-hidden">
                        {RANGE_OPTIONS.map((opt, i) => (
                            <button
                                key={opt.label}
                                type="button"
                                onClick={() => setRangeIdx(i)}
                                className={`px-3 py-[7px] text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                                    rangeIdx === i
                                        ? "bg-primary/20 text-primary-light"
                                        : "text-text-faint hover:text-text-muted hover:bg-white/[0.03]"
                                }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>

                    {isCustom && (
                        <div className="flex items-center gap-2">
                            <Calendar size={15} className="text-text-faint" strokeWidth={1.7} />
                            <input
                                type="datetime-local"
                                value={toLocalDatetime(customFrom)}
                                onChange={(e) => setCustomFrom(e.target.value)}
                                className="h-[34px] px-2.5 rounded-[8px] text-[12.5px] text-white bg-input-alt border border-white/[0.08] focus:outline-none focus:border-primary/50 [color-scheme:dark]"
                            />
                            <span className="text-[12px] text-text-faint">–</span>
                            <input
                                type="datetime-local"
                                value={toLocalDatetime(customTo)}
                                onChange={(e) => setCustomTo(e.target.value)}
                                className="h-[34px] px-2.5 rounded-[8px] text-[12.5px] text-white bg-input-alt border border-white/[0.08] focus:outline-none focus:border-primary/50 [color-scheme:dark]"
                            />
                        </div>
                    )}

                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setSevOpen((p) => !p)}
                            className={`inline-flex items-center gap-2 h-[34px] px-3.5 rounded-[8px] font-semibold text-[12.5px] border transition-colors whitespace-nowrap ${
                                severities.length
                                    ? "text-primary-light bg-primary/20 border-primary-border/40"
                                    : "text-text-faint bg-card-alt border-white/[0.08] hover:text-text-muted hover:bg-white/[0.03]"
                            }`}
                        >
                            <Shield size={15} strokeWidth={1.7} />
                            Severity{severities.length ? ` (${severities.length})` : ""}
                        </button>
                        {sevOpen && (
                            <>
                                <div className="fixed inset-0 z-10" onClick={() => setSevOpen(false)} />
                                <div className="absolute right-0 top-[calc(100%+6px)] z-20 min-w-[160px] rounded-[10px] border border-white/[0.08] bg-dropdown p-1.5 shadow-xl">
                                    {SEVERITY_OPTIONS.map((opt) => (
                                        <button
                                            key={opt.key}
                                            type="button"
                                            onClick={() => toggleSeverity(opt.key)}
                                            className="flex w-full items-center gap-2.5 rounded-[6px] px-3 py-[7px] text-[12.5px] font-medium transition-colors hover:bg-white/[0.05]"
                                        >
                                            <span
                                                className={`flex h-[16px] w-[16px] items-center justify-center rounded-[4px] border text-[10px] ${
                                                    severities.includes(opt.key)
                                                        ? "border-primary bg-primary/20 text-primary-light"
                                                        : "border-white/[0.12] text-transparent"
                                                }`}
                                            >
                                                {severities.includes(opt.key) ? "✓" : ""}
                                            </span>
                                            <span
                                                className="h-2 w-2 rounded-full"
                                                style={{ backgroundColor: `var(${opt.cssVar})` }}
                                            />
                                            <span className="text-text">{opt.label}</span>
                                        </button>
                                    ))}
                                    {severities.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setSeverities([])}
                                            className="mt-1 w-full rounded-[6px] px-3 py-[6px] text-[11.5px] font-medium text-text-faint transition-colors hover:bg-white/[0.05] hover:text-text-muted"
                                        >
                                            Clear all
                                        </button>
                                    )}
                                </div>
                            </>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={handleExportCSV}
                        className="inline-flex items-center gap-2 h-[34px] px-3.5 rounded-[8px] font-semibold text-[12.5px] text-primary-soft bg-primary/[0.12] border border-primary-border/[0.23] transition-colors hover:bg-primary/20 hover:border-primary-border/40 whitespace-nowrap"
                    >
                        <Download size={15} strokeWidth={1.7} />
                        Export CSV
                    </button>
                </div>
            </div>

            <section aria-label="Alert statistics" className="mb-8 grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-[18px]">
                <StatCard label="Total alerts" icon="alert" color="var(--color-primary)" value={s.total} hint="awaiting triage" />
                <StatCard label="False positives" icon="flag" color="var(--color-role-admin)" value={s.fp} hint="of all alerts" />
                <StatCard label="Investigating" icon="eye" color="var(--color-warning)" value={s.inv} hint="Currently being handled" />
                <StatCard label="Resolved" icon="ok" color="var(--color-success)" value={s.res} hint="of all alerts" />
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
