import { useEffect, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { useWorkspace } from "@/hooks/useWorkspace";
import { getAlerts } from "../services/alerts.service";
import AlertsFilters from "../components/AlertsFilters";
import AlertsTable from "../components/AlertsTable";
import { ALERT_REFRESH_INTERVAL_MS, useAlertCounts } from "../hooks/useAlertCounts";
import { ALERT_STATUSES, SEVERITIES, TIME_RANGES } from "../types/alerts.types";
import type { AlertsQueryParams } from "../types/alerts.types";

const PER_PAGE = 15;

function useDebounce(value: string, ms: number): string {
    const [debounced, setDebounced] = useState(value);

    useEffect(() => {
        const timer = setTimeout(() => setDebounced(value), ms);
        return () => clearTimeout(timer);
    }, [value, ms]);

    return debounced;
}

export default function AlertsPage() {
    const { slug, name } = useWorkspace();
    const [searchParams, setSearchParams] = useSearchParams();
    const search = (searchParams.get("q") ?? "").slice(0, 100);
    const status = ALERT_STATUSES.find(({ value }) => value === searchParams.get("status"))?.value ?? "";
    const severity = SEVERITIES.find(({ value }) => value === searchParams.get("severity"))?.value ?? "";
    const timeMinutes = TIME_RANGES.find(({ value }) => value === Number(searchParams.get("minutes")))?.value ?? null;
    const requestedPage = Number(searchParams.get("page"));
    const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const debouncedSearch = useDebounce(search.trim(), 300);

    const params: AlertsQueryParams = {
        q: search.trim().length >= 2 && debouncedSearch.length >= 2 ? debouncedSearch : undefined,
        status: status || undefined,
        severity: severity || undefined,
        minutes: timeMinutes ?? undefined,
        page,
        per_page: PER_PAGE,
    };

    const { data, isPending, isError } = useQuery({
        queryKey: ["alerts", slug, params],
        queryFn: () => getAlerts(slug, params),
        refetchInterval: ALERT_REFRESH_INTERVAL_MS,
        placeholderData: keepPreviousData,
    });

    const { data: counts } = useAlertCounts();

    function updateFilter(key: "q" | "status" | "severity" | "minutes", value: string) {
        setSearchParams((current) => {
            const next = new URLSearchParams(current);
            if (value) next.set(key, value);
            else next.delete(key);
            next.delete("page");
            return next;
        }, { replace: key === "q" });
    }

    function setPage(value: number) {
        setSearchParams((current) => {
            const next = new URLSearchParams(current);
            if (value > 1) next.set("page", String(value));
            else next.delete("page");
            return next;
        });
    }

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

            <AlertsFilters
                search={search}
                onSearchChange={(value) => updateFilter("q", value.slice(0, 100))}
                status={status}
                onStatusChange={(value) => updateFilter("status", value)}
                severity={severity}
                onSeverityChange={(value) => updateFilter("severity", value)}
                timeMinutes={timeMinutes}
                onTimeChange={(value) => updateFilter("minutes", value === null ? "" : String(value))}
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
