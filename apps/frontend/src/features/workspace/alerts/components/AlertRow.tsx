import { ChevronRight, ShieldAlert } from "lucide-react";
import type { AlertEntry } from "../types/alerts.types";
import { severityOf, statusStyle } from "../types/alerts.types";

function formatTime(iso: string | null): { time: string; date: string } {
  if (!iso) return { time: "--:--:--", date: "--/--/----" };
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return {
    time: `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`,
    date: `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`,
  };
}

export default function AlertRow({
  alert,
  onSelect,
}: {
  alert: AlertEntry;
  onSelect: (id: number) => void;
}) {
  const sev = severityOf(alert.rule_level);
  const { time, date } = formatTime(alert.event_time);
  const cell = "border-b border-white/[0.05] py-[13px] align-middle";

  return (
    <tr
      className="cursor-pointer transition-colors hover:bg-white/[0.03]"
      onClick={() => onSelect(alert.id)}
    >
      {/* Severity (with the left accent bar that distinguishes Alerts from Logs) */}
      <td className={`${cell} pl-0 pr-[18px]`}>
        <div className="flex items-stretch">
          <span className={`mr-3 w-1 rounded-full ${sev.bar}`} />
          <span className={`self-center rounded-md border px-2 py-[3px] text-[11px] font-bold tracking-wide ${sev.cls}`}>
            {sev.label}
          </span>
        </div>
      </td>

      {/* Alert name + host */}
      <td className={`${cell} px-[18px]`}>
        <div className="flex items-center gap-3">
          <ShieldAlert size={18} className="shrink-0 text-[#ff5c8a]" />
          <div className="min-w-0">
            <button
              type="button"
              className="block max-w-full cursor-pointer truncate rounded-sm text-left font-semibold text-[#e9ecff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {alert.rule_description ?? "Alert"}
            </button>
            <div className="font-mono text-[12px] text-[#6b73a8]">on {alert.agent_id}</div>
          </div>
        </div>
      </td>

      {/* Source IP */}
      <td className={`${cell} whitespace-nowrap px-[18px]`}>
        <span className="rounded-md bg-white/5 px-2 py-[3px] font-mono text-[12.5px] text-[#c4c9ec]">
          {alert.src_ip ?? "—"}
        </span>
      </td>

      {/* Events (v1: the alert is a single event; real counts come with correlation) */}
      <td className={`${cell} whitespace-nowrap px-[18px] text-sm text-[#c4c9ec]`}>
        <b className="text-white">1</b> <span className="text-[#6b73a8]">event</span>
      </td>

      {/* Last seen */}
      <td className={`${cell} whitespace-nowrap px-[18px] font-mono text-[12.5px] text-[#c4c9ec]`}>
        {time}
        <small className="block text-[11.5px] text-[#6b73a8]">{date}</small>
      </td>

      {/* Status */}
      <td className={`${cell} whitespace-nowrap px-[18px]`}>
        <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-[3px] text-[12px] font-semibold capitalize ${statusStyle(alert.status)}`}>
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          {alert.status}
        </span>
      </td>

      {/* Open chevron (opens the modal, unlike Logs' inline expand) */}
      <td className={`${cell} px-[18px]`}>
        <ChevronRight size={16} className="text-[#6b73a8]" />
      </td>
    </tr>
  );
}
