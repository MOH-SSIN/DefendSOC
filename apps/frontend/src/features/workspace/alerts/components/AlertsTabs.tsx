import type { AlertCounts } from "../types/alerts.types";

const TABS = [
  { key: "all",           label: "All",           dot: "" },
  { key: "new",           label: "New",           dot: "bg-blue-400" },
  { key: "acknowledged",  label: "Acknowledged",  dot: "bg-fuchsia-400" },
  { key: "investigating", label: "Investigating", dot: "bg-teal-400" },
  { key: "resolved",      label: "Resolved",      dot: "bg-emerald-400" },
];

interface Props {
  active: string;
  counts?: AlertCounts;
  onChange: (key: string) => void;
}

export default function AlertsTabs({ active, counts, onChange }: Props) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-[#262a44] bg-[#12152b] p-1.5">
      {TABS.map((tab) => {
        const isActive = active === tab.key;
        const count = counts?.[tab.key as keyof AlertCounts] ?? 0;
        return (
          <button
            key={tab.key}
            onClick={() => onChange(tab.key)}
            className={[
              "flex items-center gap-2 rounded-lg px-3.5 py-2 text-[13px] font-semibold transition",
              isActive
                ? "bg-[#7c5cff22] text-white ring-1 ring-[#7c5cff66]"
                : "text-[#9aa0c3] hover:text-white hover:bg-white/5",
            ].join(" ")}
          >
            {tab.dot && <span className={`h-2 w-2 rounded-full ${tab.dot}`} />}
            <span>{tab.label}</span>
            <span className={[
              "rounded-full px-1.5 py-0.5 text-[11px] font-bold",
              isActive ? "bg-[#7c5cff33] text-white" : "bg-white/10 text-[#c7cbe6]",
            ].join(" ")}>
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}