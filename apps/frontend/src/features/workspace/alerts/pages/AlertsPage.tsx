import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useWorkspace } from "@/hooks/useWorkspace";
import { getAlerts, getAlertCounts } from "../services/alerts.service";
import AlertsTabs from "../components/AlertsTabs";
import AlertsFilters from "../components/AlertsFilters";
import AlertsTable from "../components/AlertsTable";
import type { AlertsQueryParams } from "../types/alerts.types";

const PER_PAGE = 15;
const REFETCH_INTERVAL_MS = 30_000;

function useDebounce(value: string, ms: number): string {
    const [debounced, setDebounced] = useState(value);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

    useEffect(() => {
        timer.current = setTimeout(() => setDebounced(value), ms);
        return () => clearTimeout(timer.current);
    }, [value, ms]);

    return debounced;
}

export default function AlertsPage() {
    const { slug, name } = useWorkspace();

    const [status, setStatus] = useState("all");
    const [search, setSearch] = useState("");
    const [severity, setSeverity] = useState("");
    const [timeMinutes, setTimeMinutes] = useState<number | null>(null);
    const [page, setPage] = useState(1);

    const debouncedSearch = useDebounce(search, 300);

    const params = useMemo<AlertsQueryParams>(
        () => ({
            status: status === "all" ? undefined : status,
            q: debouncedSearch || undefined,
            severity: severity || undefined,
            minutes: timeMinutes ?? undefined,
            page,
            per_page: PER_PAGE,
        }),
        [status, debouncedSearch, severity, timeMinutes, page],
    );

    const { data, isPending, isError } = useQuery({
        queryKey: ["alerts", slug, params],
        queryFn: () => getAlerts(slug, params),
        refetchInterval: REFETCH_INTERVAL_MS,
        placeholderData: keepPreviousData,
    });

    const { data: counts } = useQuery({
        queryKey: ["alerts-counts", slug],
        queryFn: () => getAlertCounts(slug),
        refetchInterval: REFETCH_INTERVAL_MS,
    });

    const resetPage = useCallback(() => setPage(1), []);

    const handleStatusChange = useCallback((v: string) => {
        setStatus(v);
        resetPage();
    }, [resetPage]);

    const handleSearchChange = useCallback((v: string) => {
        setSearch(v);
        resetPage();
    }, [resetPage]);

    const handleSeverityChange = useCallback((v: string) => {
        setSeverity(v);
        resetPage();
    }, [resetPage]);

    const handleTimeChange = useCallback((v: number | null) => {
        setTimeMinutes(v);
        resetPage();
    }, [resetPage]);

    if (isError) return <div className="p-6 text-red-400">Failed to load alerts</div>;

    return (
        <div className="w-full pt-8">
            <p className="text-[13px] text-[#6b73a8]">{name} / Alerts</p>

            <div className="flex items-center gap-[14px] flex-wrap">
                <h1 className="mb-1.5 mt-1 text-[34px] font-bold leading-tight tracking-tight text-white">
                    Alerts
                </h1>
                {counts && (
                    <span className="
                        text-[13px] font-bold text-[#ff5c7c]
                        bg-[#ff5c7c1c] border border-[#ff5c7c55]
                        rounded-full px-3 py-[3px] mt-1
                    ">
                        {counts.new.toLocaleString("en-US")} new
                    </span>
                )}
            </div>

            <p className="mb-6 text-[#9aa0c3]">
                Rule matches raised by the detection engine. Filter by status, triage each one, and update its state.
            </p>

            <AlertsTabs active={status} counts={counts} onChange={handleStatusChange} />

            <AlertsFilters
                search={search}
                onSearchChange={handleSearchChange}
                severity={severity}
                onSeverityChange={handleSeverityChange}
                timeMinutes={timeMinutes}
                onTimeChange={handleTimeChange}
                items={data?.items}
            />

            {isPending && !data ? (
                <div className="p-6 text-[#9aa0c3]">Loading alerts…</div>
            ) : data ? (
                <AlertsTable
                    alerts={data.items}
                    total={data.total}
                    page={data.page}
                    pages={data.pages}
                    onPageChange={setPage}
                />
            ) : null}
        </div>
    );
}