import { useState } from "react";
import type { DonutChartProps } from "../types/dashboard.types";
import {percent, fmt} from "./SharedComponents_1";

const R = 70
const C = 2 * Math.PI * R

export default function DonutChart({ types, total }: DonutChartProps) {
  const [active, setActive] = useState<number | null>(null)
  const withData = types.filter((t) => t.count).length
  const gap = withData > 1 ? 2.5 : 0

  let offset = 0
  const segments = types.map((t, i) => {
    const len = total ? (t.count / total) * C : 0
    const seg = { ...t, i, len, offset }
    offset += len
    return seg
  })
  const current = active != null ? types[active] : null

  return (
    <div className="mt-[22px] flex flex-1 flex-wrap items-center gap-9 max-[860px]:justify-center">
      <div className="relative size-[230px] shrink-0">
        <svg viewBox="0 0 200 200" role="img" aria-label="Pie chart of alerts by type" className="size-full -rotate-90 overflow-visible">
          <circle cx="100" cy="100" r={R} fill="none" strokeWidth="26" stroke={total ? '#ffffff0a' : '#2a2f5c'} strokeDasharray={total ? 'none' : '4 8'} strokeLinecap="round" />
          {segments.filter((s) => s.len > 0).map((s) => (
            <circle
              key={s.name}
              cx="100" cy="100" r={R} fill="none"
              stroke={s.color}
              strokeWidth={active === s.i ? 30 : 26}
              strokeDasharray={`${Math.max(0, s.len - gap)} ${C - Math.max(0, s.len - gap)}`}
              strokeDashoffset={-s.offset}
              opacity={active != null && active !== s.i ? 0.35 : 1}
              className="cursor-pointer transition-all duration-150"
              onMouseEnter={() => setActive(s.i)}
              onMouseLeave={() => setActive(null)}
            >
              <title>{`${s.name}: ${fmt(s.count)}`}</title>
            </circle>
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-[46px] text-center">
          <b className="text-[34px] font-bold leading-[1.1] tracking-tight tabular-nums">{fmt(current ? current.count : total)}</b>
          <span className="mt-0.5 text-xs leading-snug tracking-wide text-[#8d93b8]">{current ? current.name : 'Total alerts'}</span>
        </div>
      </div>

      <ul className="grid min-w-[240px] flex-1 gap-1">
        {types.map((t, i) => (
          <li
            key={t.name}
            onMouseEnter={() => t.count && setActive(i)}
            onMouseLeave={() => setActive(null)}
            className={`grid grid-cols-[12px_1fr_auto_48px] items-center gap-3 rounded-[10px] px-3 py-[9px] text-sm transition-colors hover:bg-white/5 ${active === i ? 'bg-white/5' : ''}`}
          >
            <i className="size-3 rounded-[4px]" style={{ background: t.count ? t.color : '#2a2f5c' }} />
            <span className={`font-medium ${t.count ? 'text-[#d5d9f5]' : 'text-faint'}`}>{t.name}</span>
            <span className={`font-bold tabular-nums ${t.count ? '' : 'text-faint'}`}>{fmt(t.count)}</span>
            <span className="text-right text-[13px] text-[#8d93b8] tabular-nums">{percent(t.count, total)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}