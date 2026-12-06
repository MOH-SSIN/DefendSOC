import { TriangleAlert, Flag, Eye, CircleCheck } from "lucide-react";
import type { LucideProps } from "lucide-react";
import type { FC } from "react";
import type { StatCardProps } from "../types/dashboard.types";
import { useCountUp, fmt } from "./SharedComponents_1";

const iconMap: Record<string, FC<LucideProps>> = {
    alert: TriangleAlert,
    flag: Flag,
    eye: Eye,
    ok: CircleCheck,
};

export default function StatCard({ label, value, hint, icon, color }: StatCardProps) {
    const shown = useCountUp(value, true);
    const LucideIcon = iconMap[icon];
    return (
        <div style={{ color }} className="surface relative flex flex-col gap-1.5 overflow-hidden py-5 pl-[26px] pr-[22px] transition hover:-translate-y-0.5 hover:border-primary-border/25">
            <span className="absolute inset-y-0 left-0 w-1 bg-linear-to-b from-(--c) to-transparent" />
            <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-semibold uppercase tracking-[.14em] text-faint">{label}</span>
                <span className="grid size-9 place-items-center rounded-[10px] border border-[color-mix(in_srgb,var(--c)_35%,transparent)] bg-[color-mix(in_srgb,var(--c)_14%,transparent)] text-(--c)">
                    {LucideIcon && <LucideIcon className="size-[18px]" strokeWidth={1.7} />}
                </span>
            </div>
            <div className="text-[38px] font-bold leading-[1.1] tracking-tight tabular-nums">{fmt(shown)}</div>
            <div className="text-[13px] text-text-hint">{hint}</div>
        </div>
    );
}
