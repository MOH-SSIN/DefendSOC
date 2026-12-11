import { Download } from "lucide-react";
import SearchBar from "@/components/ui/SearchBar";
import FilterDropdown from "@/components/ui/FilterDropdown";
import { ALERT_STATUSES, SEVERITIES, TIME_RANGES } from "../types/alerts.types";
import type { AlertEntry } from "../types/alerts.types";

interface Props {
  search: string;
  onSearchChange: (v: string) => void;
  status: string;
  onStatusChange: (v: string) => void;
  severity: string;
  onSeverityChange: (v: string) => void;
  timeMinutes: number | null;
  onTimeChange: (v: number | null) => void;
  items?: AlertEntry[];
}

export default function AlertsFilters({
  search, onSearchChange, status, onStatusChange, severity, onSeverityChange, timeMinutes, onTimeChange, items,
}: Props) {
  const timeOptions = TIME_RANGES.map((t) => ({
    value: t.value === null ? "" : String(t.value),
    label: t.label,
  }));

  const handleExport = () => {
    if (!items?.length) return;
    const q = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const header = "id,time,level,rule_id,rule,source_ip,status,message";
    const rows = items.map((a) =>
      [a.id, a.event_time ?? "", a.rule_level ?? "", a.rule_id ?? "", a.rule_description ?? "", a.src_ip ?? "", a.status, a.full_log ?? ""]
        .map((v) => q(String(v))).join(","),
    );
    const csv = [header, ...rows].join("\n");
    const el = document.createElement("a");
    el.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    el.download = "defendsoc-alerts.csv";
    el.click();
    setTimeout(() => URL.revokeObjectURL(el.href), 1000);
  };

  return (
    <div className="flex gap-3 flex-wrap items-center mb-[18px] p-3 rounded-[14px] bg-[#0a0b22] border border-white/[0.08]">
      <SearchBar
        value={search}
        onChange={onSearchChange}
        placeholder="Search alerts, host, IP…"
        className="min-w-[220px] flex-1"
      />

      <FilterDropdown
        label="Status"
        value={status}
        options={ALERT_STATUSES}
        onChange={onStatusChange}
      />

      <FilterDropdown
        label="Severity"
        value={severity}
        options={SEVERITIES}
        onChange={onSeverityChange}
      />

      <div className="relative inline-block">
        <FilterDropdown
          label="Time"
          value={timeMinutes === null ? "" : String(timeMinutes)}
          options={timeOptions}
          onChange={(v) => onTimeChange(v ? Number(v) : null)}
        />
      </div>

      <button
        type="button"
        onClick={handleExport}
        className="inline-flex items-center gap-2 h-[42px] px-4 rounded-[10px] font-semibold text-sm text-[#bcd0ff] bg-[#3b82f6]/[0.12] border border-[#6d8cff]/[0.23] transition-colors hover:bg-[#3b82f6]/20 hover:border-[#6d8cff]/40 whitespace-nowrap"
      >
        <Download size={17} strokeWidth={1.7} />
        Export CSV
      </button>
    </div>
  );
}
