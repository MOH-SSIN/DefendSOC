import { useState, useMemo, useCallback } from "react";
import type { TimelinePoint } from "../types/dashboard.types";

interface Props {
    timeline: TimelinePoint[];
}

const W = 720;
const H = 220;
const PAD = { top: 24, right: 16, bottom: 32, left: 44 };
const CHART_W = W - PAD.left - PAD.right;
const CHART_H = H - PAD.top - PAD.bottom;
const ACCENT = "#3b82f6";
const GRID = "#ffffff0a";

function formatDate(iso: string): string {
    const d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function AlertTimelineCard({ timeline }: Props) {
    const [hovered, setHovered] = useState<number | null>(null);

    const max = useMemo(
        () => Math.max(1, ...timeline.map((p) => p.count)),
        [timeline],
    );

    const yTicks = useMemo(() => {
        const step = Math.max(1, Math.ceil(max / 4));
        const ticks: number[] = [0];
        while (ticks[ticks.length - 1] + step <= max) {
            ticks.push(ticks[ticks.length - 1] + step);
        }
        if (ticks[ticks.length - 1] < max) ticks.push(max);
        return ticks;
    }, [max]);

    const points = useMemo(() => {
        if (timeline.length < 2) return [];
        return timeline.map((p, i) => ({
            x: PAD.left + (i / (timeline.length - 1)) * CHART_W,
            y: PAD.top + CHART_H - (p.count / max) * CHART_H,
            ...p,
        }));
    }, [timeline, max]);

    const linePath = useMemo(() => {
        if (points.length < 2) return "";
        return points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
    }, [points]);

    const areaPath = useMemo(() => {
        if (points.length < 2) return "";
        const bottom = PAD.top + CHART_H;
        return `${linePath} L${points[points.length - 1].x},${bottom} L${points[0].x},${bottom} Z`;
    }, [linePath, points]);

    const xLabels = useMemo(() => {
        if (timeline.length <= 7) return timeline.map((_, i) => i);
        const step = Math.max(1, Math.floor(timeline.length / 6));
        const idxs: number[] = [0];
        for (let i = step; i < timeline.length - 1; i += step) idxs.push(i);
        idxs.push(timeline.length - 1);
        return idxs;
    }, [timeline]);

    const handleMove = useCallback(
        (e: React.MouseEvent<SVGRectElement>) => {
            if (!points.length) return;
            const svg = e.currentTarget.ownerSVGElement;
            if (!svg) return;
            const rect = svg.getBoundingClientRect();
            const mx = ((e.clientX - rect.left) / rect.width) * W;
            let closest = 0;
            let best = Infinity;
            for (let i = 0; i < points.length; i++) {
                const d = Math.abs(points[i].x - mx);
                if (d < best) { best = d; closest = i; }
            }
            setHovered(closest);
        },
        [points],
    );

    if (!timeline.length) {
        return (
            <section className="surface p-6">
                <h2 className="text-lg font-semibold leading-snug tracking-tight">Alert Timeline</h2>
                <p className="mt-0.5 text-[13.5px] text-muted">No alert data available yet.</p>
            </section>
        );
    }

    const hp = hovered !== null ? points[hovered] : null;

    return (
        <section className="surface p-6">
            <div className="flex items-center justify-between mb-1">
                <div>
                    <h2 className="text-lg font-semibold leading-snug tracking-tight">Alert Timeline</h2>
                    <p className="mt-0.5 text-[13.5px] text-muted">Daily alert volume over the last {timeline.length} days.</p>
                </div>
                {hp && (
                    <div className="text-right">
                        <span className="text-[22px] font-bold tabular-nums text-white">{hp.count}</span>
                        <span className="ml-2 text-xs text-[#8d93b8]">{formatDate(hp.date)}</span>
                    </div>
                )}
            </div>

            <svg viewBox={`0 0 ${W} ${H}`} className="w-full mt-2" role="img" aria-label="Alert timeline chart">
                <defs>
                    <linearGradient id="area-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={ACCENT} stopOpacity="0.25" />
                        <stop offset="100%" stopColor={ACCENT} stopOpacity="0" />
                    </linearGradient>
                </defs>

                {yTicks.map((v) => {
                    const y = PAD.top + CHART_H - (v / max) * CHART_H;
                    return (
                        <g key={v}>
                            <line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y} stroke={GRID} />
                            <text x={PAD.left - 8} y={y + 4} textAnchor="end" className="fill-[#6b73a8] text-[11px]">
                                {v}
                            </text>
                        </g>
                    );
                })}

                {areaPath && <path d={areaPath} fill="url(#area-fill)" />}
                {linePath && (
                    <path d={linePath} fill="none" stroke={ACCENT} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                )}

                {xLabels.map((i) => {
                    const p = points[i];
                    if (!p) return null;
                    return (
                        <text key={i} x={p.x} y={H - 6} textAnchor="middle" className="fill-[#6b73a8] text-[11px]">
                            {formatDate(p.date)}
                        </text>
                    );
                })}

                {hp && (
                    <>
                        <line x1={hp.x} x2={hp.x} y1={PAD.top} y2={PAD.top + CHART_H} stroke={ACCENT} strokeWidth="1" strokeDasharray="4 3" opacity="0.5" />
                        <circle cx={hp.x} cy={hp.y} r="5" fill={ACCENT} stroke="#0a0b22" strokeWidth="2" />
                    </>
                )}

                <rect
                    x={PAD.left}
                    y={PAD.top}
                    width={CHART_W}
                    height={CHART_H}
                    fill="transparent"
                    onMouseMove={handleMove}
                    onMouseLeave={() => setHovered(null)}
                />
            </svg>
        </section>
    );
}
