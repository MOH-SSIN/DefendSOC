import { apiFetch } from "@/lib/api";
import type {
  AlertsResponse,
  AlertCounts,
  AlertDetail,
  AlertsQueryParams,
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
      status: params.status,
      q: params.q,
      severity: params.severity,
      minutes: params.minutes,
      page: params.page ?? 1,
      per_page: params.per_page ?? 25,
    })}`,
  );
}

export function getAlertCounts(slug: string, signal?: AbortSignal): Promise<AlertCounts> {
  return apiFetch<AlertCounts>(`/api/v1/workspace/${slug}/alerts/counts`, { signal });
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
