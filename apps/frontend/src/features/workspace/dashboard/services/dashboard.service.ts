import { apiFetch } from "@/lib/api";
import type { DashboardResponse } from "../types/dashboard.types";

export function getDashboardStats(workspaceSlug: string): Promise<DashboardResponse> {
    return apiFetch<DashboardResponse>(`/api/v1/workspace/${workspaceSlug}/dashboard`);
}
