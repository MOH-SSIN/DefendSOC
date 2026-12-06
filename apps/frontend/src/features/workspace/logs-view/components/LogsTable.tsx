import type { LogEntry } from "../types/logs.types";
import LogRow from "./LogRow";

interface Props {
    logs: LogEntry[];
    total: number;
    page: number;
    pages: number;
    onPageChange: (page: number) => void;
}

export default function LogsTable({ logs, total, page, pages, onPageChange }: Props) {
    const start = (page - 1) * 15 + 1;
    const end = start + logs.length - 1;

    return (
        <>
            <div className="
                rounded-2xl border border-white/[0.08] overflow-x-auto
                bg-[linear-gradient(160deg,#ffffff08,#ffffff02),var(--color-card)]
            ">
                <table className="w-full border-collapse min-w-[860px]">
                    <thead>
                        <tr>
                            <th className="text-left px-[18px] py-[14px] text-xs tracking-[0.12em] uppercase font-semibold text-text-faint border-b border-white/[0.08] whitespace-nowrap">
                                Time
                            </th>
                            <th className="text-left px-[18px] py-[14px] text-xs tracking-[0.12em] uppercase font-semibold text-text-faint border-b border-white/[0.08] whitespace-nowrap">
                                Source
                            </th>
                            <th className="text-left px-[18px] py-[14px] text-xs tracking-[0.12em] uppercase font-semibold text-text-faint border-b border-white/[0.08] whitespace-nowrap">
                                Type
                            </th>
                            <th className="text-left px-[18px] py-[14px] text-xs tracking-[0.12em] uppercase font-semibold text-text-faint border-b border-white/[0.08] whitespace-nowrap">
                                Message
                            </th>
                            <th className="px-[18px] py-[14px] border-b border-white/[0.08]" aria-label="Expand" />
                        </tr>
                    </thead>
                    <tbody>
                        {logs.map((log) => (
                            <LogRow key={log.id} log={log} />
                        ))}
                    </tbody>
                </table>

                {logs.length === 0 && (
                    <div className="text-center text-text-muted py-[60px] px-5">
                        <b className="block text-text text-lg mb-1">No logs match your filters</b>
                        Try a different search or widen the time range.
                    </div>
                )}
            </div>

            {total > 0 && (
                <div className="flex items-center justify-between gap-[14px] flex-wrap mt-4 text-[13.5px] text-text-muted">
                    <span>
                        Showing {start}–{end} of {total}
                    </span>
                    <div className="flex gap-2 items-center">
                        <button
                            type="button"
                            disabled={page <= 1}
                            onClick={() => onPageChange(page - 1)}
                            className="
                                h-9 px-[14px] rounded-[9px] border border-white/[0.08]
                                bg-card text-[13.5px] font-semibold text-text-soft
                                enabled:hover:border-primary-border/40 enabled:hover:text-white
                                disabled:opacity-40 disabled:cursor-default
                            "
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
                            className="
                                h-9 px-[14px] rounded-[9px] border border-white/[0.08]
                                bg-card text-[13.5px] font-semibold text-text-soft
                                enabled:hover:border-primary-border/40 enabled:hover:text-white
                                disabled:opacity-40 disabled:cursor-default
                            "
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}
