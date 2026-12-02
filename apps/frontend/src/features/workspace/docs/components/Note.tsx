import { TriangleAlert, Info, CircleCheck } from "lucide-react";
import type { LucideProps } from "lucide-react";
import type { FC } from "react";
import type { NoteProps } from "../types/docs.types";

const iconMap: Record<string, FC<LucideProps>> = {
    alert: TriangleAlert,
    info: Info,
    ok: CircleCheck,
};

export const Note = ({ icon, className, children }: NoteProps) => {
    const LucideIcon = iconMap[icon];
    return (
        <div className={`flex gap-3 rounded-xl border p-4 ${className}`}>
            {LucideIcon && <LucideIcon className="mt-0.5 size-5 shrink-0" strokeWidth={1.7} />}
            <div>{children}</div>
        </div>
    );
};
