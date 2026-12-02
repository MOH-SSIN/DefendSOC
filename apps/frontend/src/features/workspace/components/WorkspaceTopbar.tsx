import Avatar from "@/components/ui/Avatar";
import { useAuth } from "@/hooks/useAuth";
import { NotificationBell } from "@/features/global/notifications/components/NotificationBell";

import { useWorkspace } from "@/hooks/useWorkspace";

export default function WorkspaceTopbar() {
	const { user } = useAuth();
	const workspace = useWorkspace();
	const role = workspace.members[0].role;

	return (
		<header className="
            relative z-20 flex h-[72px] shrink-0 items-center
            justify-end gap-[14px] border-b border-border
            bg-topbar/80 px-8 backdrop-blur-xl max-[860px]:px-4
        ">

			{/* Shared global notification state and dropdown */}
			<NotificationBell />

			{/* Current user */}
			<div className="
                flex items-center gap-[10px] rounded-full
                border border-border bg-card
                py-1 pl-1 pr-[14px] max-[860px]:pr-1
            ">

				<Avatar size="sm" />

				<div className="flex flex-col leading-[1.2] max-[860px]:hidden">

					<span className="text-sm font-semibold text-text">
						{user?.username}
					</span>

					<span className="text-[11.5px] font-medium text-text-muted">
						{role}
					</span>
				</div>
			</div>
		</header>
	);
}
