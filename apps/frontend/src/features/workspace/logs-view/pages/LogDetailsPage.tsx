import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useWorkspace } from "@/hooks/useWorkspace";
import DataLoader from "@/components/ui/DataLoader";
import DataError from "@/components/ui/DataError";
import { getLogs, getLogFilters } from "../services/logs.service";
import LogsFilters from "../components/LogsFilters";
import LogsTable from "../components/LogsTable";
import type { LogsQueryParams } from "../types/logs.types";
import { CUSTOM_RANGE_VALUE } from "../types/logs.types";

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

export default function LogDetailsPage() {
    const { slug, name } = useWorkspace();

    const [search, setSearch] = useState("");
    const [eventType, setEventType] = useState("");
    const [source, setSource] = useState("");
    const [timeMinutes, setTimeMinutes] = useState<number | null>(null);
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [page, setPage] = useState(1);

    const debouncedSearch = useDebounce(search, 300);

    const isCustomRange = timeMinutes === CUSTOM_RANGE_VALUE;

    const params = useMemo<LogsQueryParams>(
        () => ({
            q: debouncedSearch || undefined,
            event_type: eventType || undefined,
            source: source || undefined,
            minutes: isCustomRange ? undefined : (timeMinutes ?? undefined),
            date_from: isCustomRange && dateFrom ? new Date(dateFrom).toISOString() : undefined,
            date_to: isCustomRange && dateTo ? new Date(dateTo).toISOString() : undefined,
            page,
            per_page: PER_PAGE,
        }),
        [debouncedSearch, eventType, source, timeMinutes, isCustomRange, dateFrom, dateTo, page],
    );

    const { data, isPending, isError } = useQuery({
        queryKey: ["logs", slug, params],
        queryFn: () => getLogs(slug, params),
        refetchInterval: REFETCH_INTERVAL_MS,
        placeholderData: keepPreviousData,
    });

    const { data: filters } = useQuery({
        queryKey: ["logs-filters", slug],
        queryFn: () => getLogFilters(slug),
        staleTime: 60_000,
    });

    const resetPage = useCallback(() => setPage(1), []);

    const handleSearchChange = useCallback((v: string) => {
        setSearch(v);
        resetPage();
    }, [resetPage]);

    const handleEventTypeChange = useCallback((v: string) => {
        setEventType(v);
        resetPage();
    }, [resetPage]);

    const handleSourceChange = useCallback((v: string) => {
        setSource(v);
        resetPage();
    }, [resetPage]);

    const handleTimeChange = useCallback((v: number | null) => {
        setTimeMinutes(v);
        if (v !== CUSTOM_RANGE_VALUE) {
            setDateFrom("");
            setDateTo("");
        }
        resetPage();
    }, [resetPage]);

    const handleDateFromChange = useCallback((v: string) => {
        setDateFrom(v);
        resetPage();
    }, [resetPage]);

    const handleDateToChange = useCallback((v: string) => {
        setDateTo(v);
        resetPage();
    }, [resetPage]);

    const handleExport = useCallback(() => {
        if (!data?.items.length) return;
        const q = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
        const header = "id,timestamp,source,event_type,src_ip,dst_ip,username,message";
        const rows = data.items.map((l) =>
            [l.id, l.event_time ?? "", l.source ?? "", l.event_type ?? "", l.src_ip ?? "", l.dst_ip ?? "", l.username ?? "", l.full_log ?? ""]
                .map((v) => q(String(v)))
                .join(","),
        );
        const csv = [header, ...rows].join("\n");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
        a.download = "defendsoc-logs.csv";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, [data]);

    if (isError) return <DataError title="Failed to load logs" message="Could not fetch log entries. The SIEM backend might be unavailable or your session may have expired." queryKey={["logs", slug]} />;

    return (
        <div className="w-full pt-8">
            <p className="text-[13px] text-[#6b73a8]">{name} / Logs</p>

            <div className="flex items-center gap-[14px] flex-wrap">
                <h1 className="mb-1.5 mt-1 text-[34px] font-bold leading-tight tracking-tight text-white">
                    Logs
                </h1>
                {data && (
                    <span className="
                        text-[13px] font-bold text-[#ffa62b]
                        bg-[#ffa62b1c] border border-[#ffa62b55]
                        rounded-full px-3 py-[3px] mt-1
                    ">
                        {data.total.toLocaleString("en-US")} {data.total === 1 ? "event" : "events"}
                    </span>
                )}
            </div>

            <p className="mb-6 text-[#9aa0c3]">
                Raw events collected by the agents running on your machines. Click a row to see its details.
            </p>

            <LogsFilters
                search={search}
                onSearchChange={handleSearchChange}
                eventType={eventType}
                onEventTypeChange={handleEventTypeChange}
                source={source}
                onSourceChange={handleSourceChange}
                timeMinutes={timeMinutes}
                onTimeChange={handleTimeChange}
                dateFrom={dateFrom}
                dateTo={dateTo}
                onDateFromChange={handleDateFromChange}
                onDateToChange={handleDateToChange}
                filters={filters}
                onExport={handleExport}
            />

            {isPending && !data ? (
                <DataLoader message="Loading logs..." rows={5} />
            ) : data ? (
                <LogsTable
                    logs={data.items}
                    total={data.total}
                    page={data.page}
                    pages={data.pages}
                    onPageChange={setPage}
                />
            ) : null}
        </div>
    );
}
