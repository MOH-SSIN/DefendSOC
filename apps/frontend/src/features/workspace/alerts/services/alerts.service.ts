import { apiFetch } from "@/lib/api";
import type {
  AlertsResponse,
  AlertCounts,
  AlertDetail,
  AlertsQueryParams,
  AlertFiltersResponse,
} from "../types/alerts.types";

function qs(params: Record<string, string | number | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "" && v !== "all") sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export function getAlerts(
  slug: string,
  params: AlertsQueryParams = {},
): Promise<AlertsResponse> {
  return apiFetch<AlertsResponse>(
    `/api/v1/workspace/${slug}/alerts${qs({
      q: params.q,
      severity: params.severity,
      event_type: params.event_type,
      minutes: params.minutes,
      page: params.page,
      per_page: params.per_page,
    })}`,
  );
}
export function getAlertFilters(slug: string): Promise<AlertFiltersResponse> {
  return apiFetch<AlertFiltersResponse>(`/api/v1/workspace/${slug}/alerts/filters`);
}
export function getAlertCounts(slug: string): Promise<AlertCounts> {
  return apiFetch<AlertCounts>(`/api/v1/workspace/${slug}/alerts/counts`);
}

export function getAlertDetail(
  slug: string,
  id: number | string,
): Promise<AlertDetail> {
  return apiFetch<AlertDetail>(`/api/v1/workspace/${slug}/alerts/${id}`);
}

export function setAlertStatus(
  slug: string,
  id: number | string,
  status: string,
): Promise<unknown> {
  return apiFetch(`/api/v1/workspace/${slug}/alerts/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}
