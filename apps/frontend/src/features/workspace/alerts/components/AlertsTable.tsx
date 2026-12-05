import { useState } from "react";
import type { AlertEntry } from "../types/alerts.types";
import AlertRow from "./AlertRow";
import AlertDetailsModal from "./AlertDetailsModal";

interface Props {
  alerts: AlertEntry[];
  total: number;
  page: number;
  pages: number;
  onPageChange: (page: number) => void;
}

export default function AlertsTable({ alerts, total, page, pages, onPageChange }: Props) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const start = (page - 1) * 15 + 1;
  const end = start + alerts.length - 1;

  const th =
    "text-left px-[18px] py-[14px] text-xs tracking-[0.12em] uppercase font-semibold text-[#6b73a8] border-b border-white/[0.08] whitespace-nowrap";

  return (
    <>
      <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[linear-gradient(160deg,#ffffff08,#ffffff02),#0b0c24]">
        <table className="w-full min-w-[920px] border-collapse">
          <thead>
            <tr>
              <th className={th}>Severity</th>
              <th className={th}>Alert</th>
              <th className={th}>Source</th>
              <th className={th}>Events</th>
              <th className={th}>Last Seen</th>
              <th className={th}>Status</th>
              <th className="border-b border-white/[0.08] px-[18px] py-[14px]" aria-label="Open" />
            </tr>
          </thead>
          <tbody>
            {alerts.map((a) => (
              <AlertRow key={a.id} alert={a} onSelect={setSelectedId} />
            ))}
          </tbody>
        </table>

        {alerts.length === 0 && (
          <div className="px-5 py-[60px] text-center text-[#9aa0c3]">
            <b className="mb-1 block text-lg text-[#e9ecff]">No alerts match your filters</b>
            Try a different tab, search or time range.
          </div>
        )}
      </div>

      {total > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-[14px] text-[13.5px] text-[#9aa0c3]">
          <span>
            Showing {start}–{end} of {total}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="h-9 rounded-[9px] border border-white/[0.08] bg-[#0b0c24] px-[14px] text-[13.5px] font-semibold text-[#c4c9ec] enabled:hover:border-[#6d8cff66] enabled:hover:text-white disabled:cursor-default disabled:opacity-40"
            >
              Previous
            </button>
            <span>
              Page {page} of {pages}
            </span>
            <button
              type="button"
              disabled={page >= pages}
              onClick={() => onPageChange(page + 1)}
              className="h-9 rounded-[9px] border border-white/[0.08] bg-[#0b0c24] px-[14px] text-[13.5px] font-semibold text-[#c4c9ec] enabled:hover:border-[#6d8cff66] enabled:hover:text-white disabled:cursor-default disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {selectedId !== null && (
        <AlertDetailsModal alertId={selectedId} onClose={() => setSelectedId(null)} />
      )}
    </>
  );
}