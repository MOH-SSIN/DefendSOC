import { Bell } from "lucide-react";

import Avatar from "@/components/ui/Avatar";
import { useAuth } from "@/hooks/useAuth";

import { useWorkspace } from "@/hooks/useWorkspace";

export default function WorkspaceTopbar() {
	const { user } = useAuth();
	const workspace = useWorkspace();
	const role = workspace.members[0].role;

	return (
		<header className="
            relative z-20 flex h-[72px] shrink-0 items-center
            justify-end gap-[14px] border-b border-white/[0.08]
            bg-[#050514cc] px-8 backdrop-blur-xl max-[860px]:px-4
        ">

			{/* Notifications */}
			<button
				type="button"
				aria-label="Notifications"
				className="
                    relative grid h-[42px] w-[42px] place-items-center
                    rounded-[11px] border border-white/[0.08] bg-[#0b0c24]
                    text-[#9aa0c3] transition-colors hover:border-white/[0.19] hover:text-white
                "
			>
				<Bell size={20} strokeWidth={1.7} />

				<span className="
                    absolute right-[8px] top-[8px] h-2 w-2
                    rounded-full border-2 border-[#0b0c24]
                    bg-[#ffa62b] shadow-[0_0_8px_#ffa62b]
                " />
			</button>

			{/* Current user */}
			<div className="
                flex items-center gap-[10px] rounded-full
                border border-white/[0.08] bg-[#0b0c24]
                py-1 pl-1 pr-[14px] max-[860px]:pr-1
            ">

				<Avatar size="sm" />

				<div className="flex flex-col leading-[1.2] max-[860px]:hidden">

					<span className="text-sm font-semibold text-[#e9ecff]">
						{user?.username}
					</span>

					<span className="text-[11.5px] font-medium text-[#8d93b8]">
						{role}
					</span>
				</div>
			</div>
		</header>
	);
}
