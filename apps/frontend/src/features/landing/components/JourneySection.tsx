import {
    UserPlus,
    Server,
    LayoutDashboard,
    Bell,
    Search,
    CheckCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface Step {
    icon: LucideIcon;
    number: string;
    title: string;
    description: string;
}

const STEPS: Step[] = [
    {
        icon: UserPlus,
        number: "01",
        title: "Create a workspace",
        description:
            "Sign up, name your workspace and invite your team. Roles are assigned during invitation — Owner, SOC Admin or Analyst.",
    },
    {
        icon: Server,
        number: "02",
        title: "Connect Wazuh agents",
        description:
            "Point your Wazuh manager at DefendSOC. Logs and alerts start flowing in through the correlation engine automatically.",
    },
    {
        icon: LayoutDashboard,
        number: "03",
        title: "Monitor the dashboard",
        description:
            "Real-time charts show alert volume, type breakdown and trends. Filter by date range and export reports to CSV.",
    },
    {
        icon: Bell,
        number: "04",
        title: "Triage alerts",
        description:
            "New alerts land in the pipeline. SOC admins acknowledge, investigate or mark false positives — the status updates live for everyone.",
    },
    {
        icon: Search,
        number: "05",
        title: "Investigate in logs",
        description:
            "Pivot from an alert to raw logs. Search by IP, source or keyword and correlate events across agents and time windows.",
    },
    {
        icon: CheckCircle,
        number: "06",
        title: "Resolve and document",
        description:
            "Mark the alert resolved, discuss findings in SOC chat and update the runbook docs so the next analyst is faster.",
    },
];

export default function JourneySection() {
    return (
        <section id="how" className="py-[100px]">
            <div className="mx-auto w-full max-w-[1100px] px-6">
                <div className="mb-14 text-center">
                    <p className="text-[13px] font-semibold uppercase tracking-[0.28em] text-[#3b6fe0]">
                        How it works
                    </p>
                    <h2 className="mx-auto mb-4 mt-3 max-w-[520px] text-[clamp(28px,4vw,40px)] font-bold leading-[1.15] tracking-[-0.01em] text-[#e9ecff]">
                        From sign-up to resolved incident
                    </h2>
                    <p className="mx-auto max-w-[480px] text-[16px] leading-relaxed text-[#9aa0c3]">
                        Six steps from creating your workspace to closing your first alert.
                    </p>
                </div>

                <div className="relative">
                    {/* Vertical connector line (desktop) */}
                    <div className="absolute left-[27px] top-[40px] hidden h-[calc(100%-80px)] w-px bg-gradient-to-b from-[#3b82f6]/40 via-[#3b82f6]/20 to-transparent min-[700px]:block" />

                    <div className="grid gap-10 min-[700px]:gap-0">
                        {STEPS.map((step) => (
                            <div
                                key={step.number}
                                className="group relative flex gap-6 min-[700px]:gap-8 min-[700px]:py-7"
                            >
                                {/* Number circle */}
                                <div className="relative z-10 flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full border border-[#3b82f6]/30 bg-[#0a0b22] text-[14px] font-bold tabular-nums text-[#3b82f6] transition-colors group-hover:border-[#3b82f6]/60 group-hover:bg-[#3b82f6]/[0.1]">
                                    {step.number}
                                </div>

                                {/* Content */}
                                <div className="min-w-0 pt-1.5">
                                    <div className="mb-2 flex items-center gap-3">
                                        <step.icon
                                            size={18}
                                            strokeWidth={1.8}
                                            className="shrink-0 text-[#3b82f6]"
                                        />
                                        <h3 className="text-[17px] font-semibold text-[#e9ecff]">
                                            {step.title}
                                        </h3>
                                    </div>
                                    <p className="max-w-[480px] text-[14.5px] leading-[1.65] text-[#9aa0c3]">
                                        {step.description}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
