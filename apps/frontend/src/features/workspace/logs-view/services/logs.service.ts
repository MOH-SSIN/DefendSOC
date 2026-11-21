import { apiFetch } from "@/lib/api";
import type { LogsResponse, LogFiltersResponse, LogsQueryParams, LogEntry } from "../types/logs.types";

export function getLogs(workspaceSlug: string, params: LogsQueryParams): Promise<LogsResponse> {
    const sp = new URLSearchParams();
    if (params.q) sp.set("q", params.q);
    if (params.event_type) sp.set("event_type", params.event_type);
    if (params.source) sp.set("source", params.source);
    if (params.minutes) sp.set("minutes", String(params.minutes));
    if (params.page) sp.set("page", String(params.page));
    if (params.per_page) sp.set("per_page", String(params.per_page));

    const qs = sp.toString();
    return apiFetch<LogsResponse>(`/api/v1/workspace/${workspaceSlug}/logs${qs ? `?${qs}` : ""}`);
}

export function getLogFilters(workspaceSlug: string): Promise<LogFiltersResponse> {
    return apiFetch<LogFiltersResponse>(`/api/v1/workspace/${workspaceSlug}/logs/filters`);
}

export function getLogDetail(workspaceSlug: string, logId: number): Promise<LogEntry> {
    return apiFetch<LogEntry>(`/api/v1/workspace/${workspaceSlug}/logs/${logId}`);
}
