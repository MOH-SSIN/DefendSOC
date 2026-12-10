import {
    BarChart3,
    ShieldAlert,
    FileSearch,
    MessageSquareLock,
    Users,
    BookOpen,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface SolutionCard {
    icon: LucideIcon;
    title: string;
    description: string;
}

const SOLUTIONS: SolutionCard[] = [
    {
        icon: BarChart3,
        title: "Analytics Dashboard",
        description:
            "Visualize your security posture with interactive charts, live statistics, flexible date ranges and one-click CSV exports.",
    },
    {
        icon: ShieldAlert,
        title: "Alert Management",
        description:
            "Review, investigate and close Wazuh alerts inside a shared pipeline that tracks every status change per role.",
    },
    {
        icon: FileSearch,
        title: "Log Explorer",
        description:
            "Search and filter raw log entries from all connected agents using full-text queries across sources, IPs and timestamps.",
    },
    {
        icon: MessageSquareLock,
        title: "SOC Chat",
        description:
            "Coordinate with your security team in real-time channels built directly into the console, so context stays in one place.",
    },
    {
        icon: Users,
        title: "Team & Roles",
        description:
            "Assign Owner, SOC Admin or SOC Analyst roles with fine-grained permissions so every member accesses only what they need.",
    },
    {
        icon: BookOpen,
        title: "Runbook Docs",
        description:
            "Keep playbooks, standard procedures and onboarding guides inside the platform, right next to the operational data.",
    },
];

export default function SolutionsSection() {
    return (
        <section id="solutions" className="py-[100px]">
            <div className="mx-auto w-full max-w-[1100px] px-6">
                <p className="text-[13px] font-semibold uppercase tracking-[0.28em] text-[#3b6fe0]">
                    Our solutions
                </p>
                <h2 className="mb-4 mt-3 text-[clamp(28px,4vw,40px)] font-bold leading-[1.15] tracking-[-0.01em] text-[#e9ecff]">
                    All the tools your SOC<br className="hidden min-[600px]:block" /> relies on, unified
                </h2>
                <p className="mb-14 max-w-[520px] text-[16px] leading-relaxed text-[#9aa0c3]">
                    DefendSOC brings monitoring, alerting, investigation and team coordination into a single workspace so you can focus on threats instead of switching tabs.
                </p>

                <div className="grid grid-cols-1 gap-5 min-[600px]:grid-cols-2 min-[960px]:grid-cols-3">
                    {SOLUTIONS.map((s) => (
                        <div
                            key={s.title}
                            className="group rounded-[14px] border border-[#ffffff0a] bg-[#0a0b22] p-7 transition-colors hover:border-[#3b82f6]/30 hover:bg-[#0d0f2a]"
                        >
                            <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#3b82f6]/[0.1] text-[#3b82f6] transition-colors group-hover:bg-[#3b82f6]/[0.18]">
                                <s.icon size={22} strokeWidth={1.8} />
                            </div>
                            <h3 className="mb-2 text-[17px] font-semibold text-[#e9ecff]">
                                {s.title}
                            </h3>
                            <p className="text-[14.5px] leading-[1.65] text-[#9aa0c3]">
                                {s.description}
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
