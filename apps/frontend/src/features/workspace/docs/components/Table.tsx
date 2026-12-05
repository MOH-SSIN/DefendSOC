import type { TableProps } from "../types/docs.types"

export default function Table({ head, rows }: TableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-white/8 bg-panel">
      <table className="w-full min-w-[520px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-white/8">
            {head.map((h) => <th key={h} className="px-4 py-2.5 text-left text-[11.5px] font-semibold uppercase tracking-[.12em] text-faint">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]} className="border-b border-white/5 align-top last:border-b-0">
              {r.map((c, i) => <td key={i} className={`px-4 py-2.5 ${i === 0 ? 'font-mono text-[12.5px] text-primary-pale' : ''}`}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}