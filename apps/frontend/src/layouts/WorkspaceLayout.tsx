import { Outlet, useMatch } from "react-router-dom";

import WorkspaceSidebar from "@/features/workspace/components/WorkspaceSidebar";
import WorkspaceTopbar from "@/features/workspace/components/WorkspaceTopbar";
import { useWorkspaceAccessGuard } from "@/hooks/useWorkspaceAccessGuard";

export default function WorkspaceLayout() {
	useWorkspaceAccessGuard();
	const isChat = useMatch("/workspaces/:workspaceSlug/soc-chat") !== null;

	return (
		<div className={`flex overflow-hidden bg-page font-sans text-text ${isChat ? "h-dvh" : "h-screen"}`}>

			<WorkspaceSidebar />

			<div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">

				<div className="
                    pointer-events-none absolute -right-[160px]
                    -top-[120px] z-0 h-[420px] w-[520px] rounded-full
                    bg-[radial-gradient(circle,#6d28d933,#2563eb22_55%,transparent_72%)] blur-[40px]
                " />

				<WorkspaceTopbar />

				<main className={`z-10 min-h-0 flex-1 ${isChat ? "flex flex-col overflow-hidden" : "overflow-y-auto"}`}>
					<div className={isChat
						? "flex min-h-0 min-w-0 flex-1 flex-col p-2.5 sm:p-4 xl:px-6"
						: "px-8 pb-[60px] pt-[36px] max-[860px]:px-4 max-[860px]:pb-[50px] max-[860px]:pt-[26px]"
					}>
						<Outlet />
					</div>
				</main>
			</div>

		</div>
	);
}
