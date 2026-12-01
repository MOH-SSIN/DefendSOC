export interface LogEntry {
    id: number;
    agent_id: string;
    event_time: string | null;
    decoder: string | null;
    location: string | null;
    full_log: string | null;
    source: string | null;
    event_type: string | null;
    src_ip: string | null;
    dst_ip: string | null;
    username: string | null;
    received_at: string | null;
}

export interface LogsResponse {
    items: LogEntry[];
    total: number;
    page: number;
    per_page: number;
    pages: number;
}

export interface LogFiltersResponse {
    event_types: string[];
    sources: string[];
}

export interface LogsQueryParams {
    q?: string;
    event_type?: string;
    source?: string;
    minutes?: number;
    page?: number;
    per_page?: number;
}

export type TimeRange = {
    label: string;
    value: number | null;
};

export const TIME_RANGES: TimeRange[] = [
    { label: "All time", value: null },
    { label: "Last 15 min", value: 15 },
    { label: "Last hour", value: 60 },
    { label: "Last 24 hours", value: 1440 },
    { label: "Last 7 days", value: 10080 },
    { label: "Last 30 days", value: 43200 },
];
