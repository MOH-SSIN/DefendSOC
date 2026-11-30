import { Download } from "lucide-react";
import SearchBar from "@/components/ui/SearchBar";
import FilterDropdown from "@/components/ui/FilterDropdown";
import type { LogFiltersResponse } from "../types/logs.types";
import { TIME_RANGES, CUSTOM_RANGE_VALUE } from "../types/logs.types";

interface Props {
    search: string;
    onSearchChange: (v: string) => void;
    eventType: string;
    onEventTypeChange: (v: string) => void;
    source: string;
    onSourceChange: (v: string) => void;
    timeMinutes: number | null;
    onTimeChange: (v: number | null) => void;
    dateFrom: string;
    dateTo: string;
    onDateFromChange: (v: string) => void;
    onDateToChange: (v: string) => void;
    filters: LogFiltersResponse | undefined;
    onExport: () => void;
}

export default function LogsFilters({
    search,
    onSearchChange,
    eventType,
    onEventTypeChange,
    source,
    onSourceChange,
    timeMinutes,
    onTimeChange,
    dateFrom,
    dateTo,
    onDateFromChange,
    onDateToChange,
    filters,
    onExport,
}: Props) {
    const typeOptions = [
        { value: "", label: "All" },
        ...(filters?.event_types ?? []).map((t) => ({ value: t, label: t })),
    ];

    const sourceOptions = [
        { value: "", label: "All" },
        ...(filters?.sources ?? []).map((s) => ({ value: s, label: s })),
    ];

    const timeOptions = TIME_RANGES.map((t) => ({
        value: t.value === null ? "" : String(t.value),
        label: t.label,
    }));

    const isCustomRange = timeMinutes === CUSTOM_RANGE_VALUE;

    return (
        <div className="
            flex gap-3 flex-wrap items-center mb-[18px] p-3
            rounded-[14px] bg-[#0a0b22] border border-white/[0.08]
        ">
            <SearchBar
                value={search}
                onChange={onSearchChange}
                placeholder="Search message, host, IP or user"
                className="min-w-[220px] flex-1"
            />

            <FilterDropdown
                label="Type"
                value={eventType}
                options={typeOptions}
                onChange={onEventTypeChange}
            />
            <FilterDropdown
                label="Source"
                value={source}
                options={sourceOptions}
                onChange={onSourceChange}
            />

            <div className="relative inline-block">
                <FilterDropdown
                    label="Time"
                    value={timeMinutes === null ? "" : String(timeMinutes)}
                    options={timeOptions}
                    onChange={(v) => onTimeChange(v ? Number(v) : null)}
                />
            </div>

            {isCustomRange && (
                <div className="flex items-center gap-2 flex-wrap">
                    <label className="text-xs text-[#6b73a8]">From</label>
                    <input
                        type="datetime-local"
                        value={dateFrom}
                        onChange={(e) => onDateFromChange(e.target.value)}
                        className="
                            h-[42px] px-3 rounded-[10px] text-sm text-white
                            bg-[#111336] border border-white/[0.08]
                            focus:outline-none focus:border-[#3b82f6]/50
                            [color-scheme:dark]
                        "
                    />
                    <label className="text-xs text-[#6b73a8]">To</label>
                    <input
                        type="datetime-local"
                        value={dateTo}
                        onChange={(e) => onDateToChange(e.target.value)}
                        className="
                            h-[42px] px-3 rounded-[10px] text-sm text-white
                            bg-[#111336] border border-white/[0.08]
                            focus:outline-none focus:border-[#3b82f6]/50
                            [color-scheme:dark]
                        "
                    />
                </div>
            )}

            <button
                type="button"
                onClick={onExport}
                className="
                    inline-flex items-center gap-2 h-[42px] px-4
                    rounded-[10px] font-semibold text-sm text-[#bcd0ff]
                    bg-[#3b82f6]/[0.12] border border-[#6d8cff]/[0.23]
                    transition-colors hover:bg-[#3b82f6]/20 hover:border-[#6d8cff]/40
                    whitespace-nowrap
                "
            >
                <Download size={17} strokeWidth={1.7} />
                Export CSV
            </button>
        </div>
    );
}
