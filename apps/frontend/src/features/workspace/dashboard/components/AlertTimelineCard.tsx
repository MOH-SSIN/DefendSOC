import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    CartesianGrid,
} from "recharts";
import type { TimelinePoint } from "../types/dashboard.types";

interface Props {
    timeline: TimelinePoint[];
}

const ACCENT = "var(--color-primary)";

function formatDate(iso: string): string {
    const d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function AlertTimelineCard({ timeline }: Props) {
    if (!timeline.length) {
        return (
            <section className="surface p-6">
                <h2 className="text-lg font-semibold leading-snug tracking-tight">Alert Timeline</h2>
                <p className="mt-0.5 text-[13.5px] text-muted">No alert data available yet.</p>
            </section>
        );
    }

    const data = timeline.map((p) => ({
        date: formatDate(p.date),
        count: p.count,
    }));

    return (
        <section className="surface p-6">
            <div className="mb-4">
                <h2 className="text-lg font-semibold leading-snug tracking-tight">Alert Timeline</h2>
                <p className="mt-0.5 text-[13.5px] text-muted">
                    Daily alert volume over the last {timeline.length} days.
                </p>
            </div>

            <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
                    <defs>
                        <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={ACCENT} stopOpacity={0.3} />
                            <stop offset="100%" stopColor={ACCENT} stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(255,255,255,0.04)"
                        vertical={false}
                    />
                    <XAxis
                        dataKey="date"
                        tick={{ fill: "var(--color-text-faint)", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        interval="preserveStartEnd"
                    />
                    <YAxis
                        tick={{ fill: "var(--color-text-faint)", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        allowDecimals={false}
                    />
                    <Tooltip
                        contentStyle={{
                            background: "var(--color-input-alt)",
                            border: "1px solid rgba(255,255,255,0.1)",
                            borderRadius: 10,
                            fontSize: 13,
                            color: "var(--color-text-secondary)",
                        }}
                        labelStyle={{ color: "var(--color-text-hint)", marginBottom: 4 }}
                        formatter={(value) => [String(value), "Alerts"]}
                    />
                    <Area
                        type="monotone"
                        dataKey="count"
                        stroke={ACCENT}
                        strokeWidth={2.5}
                        fill="url(#areaGradient)"
                        dot={false}
                        activeDot={{
                            r: 5,
                            fill: ACCENT,
                            stroke: "var(--color-card-alt)",
                            strokeWidth: 2,
                        }}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </section>
    );
}
