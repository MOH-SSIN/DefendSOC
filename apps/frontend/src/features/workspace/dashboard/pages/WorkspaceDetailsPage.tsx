import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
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

export default function AlertGlobal()
{
    const { members, slug, name } = useWorkspace();
    const role = members[0].role;

    const { data, isError, isPending } = useQuery({
        queryKey: ["dashboard", slug],
        queryFn: () => getDashboardStats(slug),
        refetchInterval: REFETCH_INTERVAL_MS,
    });

    const { data: timelineData } = useQuery({
        queryKey: ["dashboard-timeline", slug],
        queryFn: () => getAlertTimeline(slug, 14),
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

    if (isError) return <DataError title="Failed to load dashboard" message="Could not fetch dashboard statistics. The backend service might be unavailable or your session may have expired." queryKey={["dashboard", slug]} />;
    if (isPending || !s) return <DataLoader message="Loading dashboard..." rows={3} />;

        //vvvvvvvvvvvvvvvvvvvvvvvvvv testing only for frontend creation , before including some parts and fetching the real stats via backend
    // const s: stats = {
    //     total: 347,
    //     awaiting: 82,
    //     fp: 31,
    //     inv: 96,
    //     res: 138,
    //     types: [
    //         { name: "Port scanning", count: 112, color: "#60a5fa" },
    //         { name: "SSH bruteforce", count: 76, color: "#f59e0b" },
    //         { name: "SQLi attack", count: 54, color: "#f87171" },
    //         { name: "SSRF attack", count: 39, color: "#a78bfa" },
    //         { name: "Other", count: 66, color: "#6fd9bb" }
    //     ]
    // };
    //^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ only for testing
    return (
    <div className="w-full pt-8">
      <p className="text-[13px] text-[#6b73a8]">{name} / Dashboard</p>
      <h1 className="mb-1.5 mt-1 text-[34px] font-bold leading-tight tracking-tight text-white">Dashboard</h1>
			<p className="mb-6 text-[#9aa0c3]">Overview of the alerts collected from the machines connected to this workspace.</p>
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
  )

}
