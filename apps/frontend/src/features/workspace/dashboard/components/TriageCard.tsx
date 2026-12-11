import type { TriageCardProps } from "../types/dashboard.types"
import { percent } from "./SharedComponents_1"

export default function TriageCard({ stats }: TriageCardProps) {
  const { total, res, inv, fp } = stats
  const w = (n : number) => `${total ? (n / total) * 100 : 0}%`
  return (
    <section className="surface grid gap-3 p-6">
      <div>
        <h2 className="text-lg font-semibold leading-snug tracking-tight">Triage progress</h2>
        <p className="mt-0.5 text-[13.5px] text-muted">Share of alerts by current status.</p>
      </div>
      <div className="mt-3.5 text-[34px] font-bold leading-[1.1] tracking-tight tabular-nums">{percent(res, total)}%</div>
      <div className="flex h-2.5 overflow-hidden rounded-full bg-white/6" aria-hidden="true">
        <span className="h-full bg-success transition-[width] duration-700" style={{ width: w(res) }} />
        <span className="h-full bg-warning transition-[width] duration-700" style={{ width: w(inv) }} />
        <span className="h-full bg-role-admin transition-[width] duration-700" style={{ width: w(fp) }} />
      </div>
      <div className="flex flex-wrap gap-4 text-[12.5px] text-text-hint">
        {[['bg-success', 'Resolved'], ['bg-warning', 'Investigating'], ['bg-role-admin', 'False positive']].map(([c, l]) => (
          <span key={l} className="flex items-center gap-[7px]"><i className={`size-2 rounded-full ${c}`} />{l}</span>
        ))}
      </div>
    </section>
  )
}