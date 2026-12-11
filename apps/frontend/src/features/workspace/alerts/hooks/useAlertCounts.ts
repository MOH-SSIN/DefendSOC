import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useWorkspace } from "@/hooks/useWorkspace";
import { getAlertCounts } from "../services/alerts.service";

export const ALERT_REFRESH_INTERVAL_MS = 30_000;

export function useAlertCounts() {
  const { slug } = useWorkspace();
  const { user } = useAuth();

  return useQuery({
    queryKey: ["alerts-counts", slug, user?.id],
    queryFn: ({ signal }) => getAlertCounts(slug, signal),
    enabled: Boolean(user?.id),
    staleTime: 5_000,
    refetchInterval: ALERT_REFRESH_INTERVAL_MS,
  });
}
