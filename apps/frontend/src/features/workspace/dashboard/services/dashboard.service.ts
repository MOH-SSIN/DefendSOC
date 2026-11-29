import { apiFetch } from "@/lib/api";
import type { DashboardResponse, TimelineResponse } from "../types/dashboard.types";

export function getDashboardStats(workspaceSlug: string): Promise<DashboardResponse> {
    return apiFetch<DashboardResponse>(`/api/v1/workspace/${workspaceSlug}/dashboard`);
}

export function getAlertTimeline(workspaceSlug: string, days = 14): Promise<TimelineResponse> {
    return apiFetch<TimelineResponse>(`/api/v1/workspace/${workspaceSlug}/dashboard/timeline?days=${days}`);
}
