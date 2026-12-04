import type { AlertsByTypeCardProps } from "../types/dashboard.types"
import HorizontalBarChart from "./HorizontalBarChart"

export default function AlertsByTypeCard({ types, total}: AlertsByTypeCardProps) {
  return (
    <section className="surface flex flex-col p-6">
      <h2 className="text-lg font-semibold leading-snug tracking-tight">Alerts by type</h2>
      <p className="mt-0.5 text-[13.5px] text-muted">Distribution of all alerts received in this workspace.</p>
      <HorizontalBarChart types={types} total={total} />
    </section>
  )
}
