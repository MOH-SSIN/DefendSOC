import { useState } from "react";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    Cell,
    ResponsiveContainer,
} from "recharts";
import type { AlertsByTypeCardProps } from "../types/dashboard.types";
import { percent, fmt } from "./SharedComponents_1";

export default function HorizontalBarChart({ types, total }: AlertsByTypeCardProps) {
    const [active, setActive] = useState<number | null>(null);

    const data = types.map((t) => ({
        name: t.name,
        count: t.count,
        color: t.color,
    }));

    return (
        <div className="mt-[22px] flex flex-1 flex-col gap-6">
            <ResponsiveContainer width="100%" height={types.length * 48 + 20}>
                <BarChart
                    data={data}
                    layout="vertical"
                    margin={{ top: 0, right: 16, bottom: 0, left: 0 }}
                    barCategoryGap="20%"
                >
                    <XAxis
                        type="number"
                        tick={{ fill: "var(--color-text-faint)", fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <YAxis
                        type="category"
                        dataKey="name"
                        width={130}
                        tick={{ fill: "var(--color-text-secondary)", fontSize: 13 }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <Tooltip
                        cursor={{ fill: "rgba(255,255,255,0.04)" }}
                        contentStyle={{
                            background: "var(--color-input-alt)",
                            border: "1px solid rgba(255,255,255,0.1)",
                            borderRadius: 10,
                            fontSize: 13,
                            color: "var(--color-text-secondary)",
                        }}
                        formatter={(value) => [fmt(Number(value)), "Alerts"]}
                    />
                    <Bar
                        dataKey="count"
                        radius={[0, 6, 6, 0]}
                        onMouseLeave={() => setActive(null)}
                    >
                        {data.map((entry, i) => (
                            <Cell
                                key={entry.name}
                                fill={entry.color}
                                opacity={active !== null && active !== i ? 0.35 : 1}
                                onMouseEnter={() => setActive(i)}
                                style={{ cursor: "pointer", transition: "opacity 0.15s" }}
                            />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>

            <ul className="grid min-w-[240px] gap-1">
                {types.map((t, i) => (
                    <li
                        key={t.name}
                        onMouseEnter={() => t.count && setActive(i)}
                        onMouseLeave={() => setActive(null)}
                        className={`grid grid-cols-[12px_1fr_auto_48px] items-center gap-3 rounded-[10px] px-3 py-[9px] text-sm transition-colors hover:bg-white/5 ${active === i ? "bg-white/5" : ""}`}
                    >
                        <i
                            className="size-3 rounded-[4px]"
                            style={{ background: t.count ? t.color : "var(--color-chart-empty)" }}
                        />
                        <span className={`font-medium ${t.count ? "text-text-secondary" : "text-faint"}`}>
                            {t.name}
                        </span>
                        <span className={`font-bold tabular-nums ${t.count ? "" : "text-faint"}`}>
                            {fmt(t.count)}
                        </span>
                        <span className="text-right text-[13px] text-text-hint tabular-nums">
                            {percent(t.count, total)}%
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}
