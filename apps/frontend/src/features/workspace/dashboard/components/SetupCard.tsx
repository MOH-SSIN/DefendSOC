import { Link } from "react-router-dom";
import { Terminal, Download, ExternalLink } from "lucide-react";
import { useWorkspace } from "@/hooks/useWorkspace";

export default function SetupCard() {
    const { id } = useWorkspace();
    return (
        <aside aria-labelledby="setup-title" className="surface border-primary-border/20! bg-[linear-gradient(160deg,var(--color-primary)/0.12,#8b5cf60f),var(--color-card)]! p-6">
            <div className="mb-3.5 grid size-[42px] place-items-center rounded-xl border border-primary-border/25 bg-brand/13 text-primary-light">
                <Terminal className="size-5" strokeWidth={1.7} />
            </div>
            <h3 id="setup-title" className="text-[17px] font-semibold leading-snug tracking-tight">Set up your machine to feed your dashboard</h3>
            <p className="mb-[18px] mt-1.5 text-[13.5px] text-muted">Download the agent script and run it on the machine you want to monitor.</p>
            <a href={`/api/v1/workspaces/${id}/download-script`} download className="flex h-[46px] w-full items-center justify-center gap-2.5 rounded-[11px] bg-linear-to-br from-brand to-[#6d4df0] text-[14.5px] font-semibold text-white shadow-[0_10px_30px_#3b82f655] transition hover:-translate-y-px hover:shadow-[0_14px_34px_#3b82f677] hover:brightness-110">
                <Download className="size-[18px]" strokeWidth={1.7} />Download script
            </a>
            <Link to="../docs" className="mt-3.5 flex items-center justify-center gap-[7px] text-[13.5px] font-medium text-primary-light hover:text-primary-pale hover:underline">
                Docs for configuring the agent<ExternalLink className="size-[15px]" strokeWidth={1.7} />
            </Link>
        </aside>
    );
}
