export interface AlertEntry {
  id: number;
  wazuh_alert_id: string;
  agent_id: string;
  rule_id: string | null;
  rule_level: number | null;
  rule_description: string | null;
  rule_groups: string[] | null;
  event_time: string | null;
  full_log: string | null;
  src_ip: string | null;
  event_type: string | null;
  status: string;
  received_at: string | null;
}

export interface AlertsResponse {
  items: AlertEntry[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
}

export interface AlertCounts {
  all: number;
  new: number;
  acknowledged: number;
  investigating: number;
  resolved: number;
  false_positive: number;
  new_by_severity: Record<AlertSeverity, number>;
}

export interface AlertDetail {
  alert: AlertEntry;
  matched_events: AlertEntry[];
}

export interface AlertsQueryParams {
  q?: string;
  status?: string;
  severity?: string;
  minutes?: number;
  page?: number;
  per_page?: number;
}

export const ALERT_LEVELS = [
  { value: "critical", label: "Critical", level: 12 },
  { value: "high", label: "High", level: 8 },
  { value: "medium", label: "Medium", level: 4 },
  { value: "low", label: "Low", level: 0 },
] as const;

export type AlertSeverity = (typeof ALERT_LEVELS)[number]["value"];

export const SEVERITIES = [{ value: "", label: "All" }, ...ALERT_LEVELS];

export const ALERT_STATUSES = [
  { value: "", label: "All" },
  { value: "new", label: "New" },
  { value: "acknowledged", label: "Acknowledged" },
  { value: "investigating", label: "Investigating" },
  { value: "resolved", label: "Resolved" },
  { value: "false_positive", label: "False positive" },
];

export type TimeRange = { label: string; value: number | null };

export const TIME_RANGES: TimeRange[] = [
  { label: "All time", value: null },
  { label: "Last 15 min", value: 15 },
  { label: "Last hour", value: 60 },
  { label: "Last 24 hours", value: 1440 },
  { label: "Last 7 days", value: 10080 },
];

// rule_level -> severity label + badge/bar colors (tweak to your theme)
export function severityOf(level: number | null) {
  const l = level ?? 0;
  if (l >= 12) return { label: "CRITICAL", cls: "text-[#ff5c8a] bg-[#ff5c8a1a] border-[#ff5c8a55]", bar: "bg-[#ff5c8a]" };
  if (l >= 8)  return { label: "HIGH",     cls: "text-[#ffa62b] bg-[#ffa62b1a] border-[#ffa62b55]", bar: "bg-[#ffa62b]" };
  if (l >= 4)  return { label: "MEDIUM",   cls: "text-[#ffd166] bg-[#ffd1661a] border-[#ffd16655]", bar: "bg-[#ffd166]" };
  return { label: "LOW", cls: "text-[#58b0ff] bg-[#58b0ff1a] border-[#58b0ff55]", bar: "bg-[#58b0ff]" };
}

// status -> badge colors (keep in sync with AlertsTabs dots)
export function statusStyle(status: string): string {
  switch (status) {
    case "new":           return "text-[#58b0ff] bg-[#58b0ff1a] border-[#58b0ff55]";
    case "acknowledged":  return "text-[#d16bff] bg-[#d16bff1a] border-[#d16bff55]";
    case "investigating": return "text-[#2dd4bf] bg-[#2dd4bf1a] border-[#2dd4bf55]";
    case "resolved":      return "text-[#34d399] bg-[#34d3991a] border-[#34d39955]";
    default:              return "text-[#9aa0c3] bg-white/5 border-white/10";
  }
}
