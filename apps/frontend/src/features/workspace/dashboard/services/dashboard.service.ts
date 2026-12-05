import { apiFetch } from "@/lib/api";
import type { DashboardResponse, TimelineResponse } from "../types/dashboard.types";

export function getDashboardStats(
    workspaceSlug: string,
    dateFrom?: string,
    dateTo?: string,
    severity?: string[],
): Promise<DashboardResponse> {
    const params = new URLSearchParams();
    if (dateFrom) params.set("date_from", dateFrom);
    if (dateTo) params.set("date_to", dateTo);
    if (severity?.length) severity.forEach((s) => params.append("severity", s));
    const qs = params.toString();
    return apiFetch<DashboardResponse>(`/api/v1/workspace/${workspaceSlug}/dashboard${qs ? `?${qs}` : ""}`);
}

export function getAlertTimeline(
    workspaceSlug: string,
    days = 14,
    dateFrom?: string,
    dateTo?: string,
    severity?: string[],
): Promise<TimelineResponse> {
    const params = new URLSearchParams();
    params.set("days", String(days));
    if (dateFrom) params.set("date_from", dateFrom);
    if (dateTo) params.set("date_to", dateTo);
    if (severity?.length) severity.forEach((s) => params.append("severity", s));
    return apiFetch<TimelineResponse>(`/api/v1/workspace/${workspaceSlug}/dashboard/timeline?${params}`);
}
