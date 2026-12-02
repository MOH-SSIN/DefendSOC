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
            "Interactive charts, real-time stats, date range filtering and CSV export — see your security posture at a glance.",
    },
    {
        icon: ShieldAlert,
        title: "Alert Management",
        description:
            "Triage, investigate and resolve Wazuh alerts in a shared pipeline with status tracking and role-based access.",
    },
    {
        icon: FileSearch,
        title: "Log Explorer",
        description:
            "Search, filter and inspect raw logs from every connected agent with full-text search across sources and IPs.",
    },
    {
        icon: MessageSquareLock,
        title: "SOC Chat",
        description:
            "Real-time channels for your security team to coordinate during incidents without leaving the console.",
    },
    {
        icon: Users,
        title: "Team & Roles",
        description:
            "Owner, SOC Admin and Analyst roles with granular permissions — each member sees only what they need.",
    },
    {
        icon: BookOpen,
        title: "Runbook Docs",
        description:
            "Built-in documentation for playbooks, procedures and onboarding guides, right next to the data.",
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
                    Everything your SOC needs,<br className="hidden min-[600px]:block" /> in one platform
                </h2>
                <p className="mb-14 max-w-[520px] text-[16px] leading-relaxed text-[#9aa0c3]">
                    DefendSOC consolidates monitoring, alerting, investigation and collaboration so your team stays focused on threats, not tools.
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
