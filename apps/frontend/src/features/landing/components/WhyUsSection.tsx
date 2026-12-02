import {
    Zap,
    Lock,
    Globe,
    LayoutDashboard,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface Reason {
    icon: LucideIcon;
    title: string;
    description: string;
    stat: string;
    statLabel: string;
}

const REASONS: Reason[] = [
    {
        icon: Zap,
        title: "Real-time ingestion",
        description:
            "Wazuh alerts and logs are correlated and stored the moment they arrive — no polling delay, no batch imports.",
        stat: "<1s",
        statLabel: "alert latency",
    },
    {
        icon: Lock,
        title: "Role-based isolation",
        description:
            "Three enforced roles ensure analysts see logs and alerts, admins manage triage, and owners control the workspace.",
        stat: "3",
        statLabel: "RBAC roles",
    },
    {
        icon: Globe,
        title: "Deploy anywhere",
        description:
            "Fully containerized with Docker Compose. Run it on a cloud VM, an on-prem server, or a laptop — same stack everywhere.",
        stat: "1",
        statLabel: "command to deploy",
    },
    {
        icon: LayoutDashboard,
        title: "Single console",
        description:
            "Dashboard, alerts, logs, chat and docs in one interface. No tab-switching between Kibana, Slack and a wiki.",
        stat: "6",
        statLabel: "tools replaced",
    },
];

export default function WhyUsSection() {
    return (
        <section id="why" className="py-[100px]">
            <div className="mx-auto w-full max-w-[1100px] px-6">
                <div className="mb-14 max-w-[540px]">
                    <p className="text-[13px] font-semibold uppercase tracking-[0.28em] text-[#3b6fe0]">
                        Why choose us
                    </p>
                    <h2 className="mb-4 mt-3 text-[clamp(28px,4vw,40px)] font-bold leading-[1.15] tracking-[-0.01em] text-[#e9ecff]">
                        Built for security teams,<br className="hidden min-[600px]:block" /> not just security tools
                    </h2>
                    <p className="text-[16px] leading-relaxed text-[#9aa0c3]">
                        Most SIEM dashboards show data. DefendSOC gives your team a workspace to act on it together.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-5 min-[600px]:grid-cols-2">
                    {REASONS.map((r) => (
                        <div
                            key={r.title}
                            className="group flex gap-5 rounded-[14px] border border-[#ffffff0a] bg-[#0a0b22] p-7 transition-colors hover:border-[#3b82f6]/30 hover:bg-[#0d0f2a]"
                        >
                            <div className="shrink-0">
                                <div className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#3b82f6]/[0.1] text-[#3b82f6] transition-colors group-hover:bg-[#3b82f6]/[0.18]">
                                    <r.icon size={22} strokeWidth={1.8} />
                                </div>
                            </div>
                            <div className="min-w-0">
                                <h3 className="mb-1.5 text-[17px] font-semibold text-[#e9ecff]">
                                    {r.title}
                                </h3>
                                <p className="mb-4 text-[14.5px] leading-[1.65] text-[#9aa0c3]">
                                    {r.description}
                                </p>
                                <div className="flex items-baseline gap-2">
                                    <span className="text-[26px] font-bold tabular-nums text-[#3b82f6]">
                                        {r.stat}
                                    </span>
                                    <span className="text-[13px] font-medium text-[#6b73a8]">
                                        {r.statLabel}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
