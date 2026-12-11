import { useCallback, useEffect } from "react";
import { Outlet, useMatch } from "react-router-dom";

import NotificationFeedDrawer from "@/features/global/notifications/components/NotificationFeedDrawer";
import WorkspaceSidebar from "@/features/workspace/components/WorkspaceSidebar";
import WorkspaceTopbar from "@/features/workspace/components/WorkspaceTopbar";
import { useSocket } from "@/hooks/useSocket";
import { useWorkspaceAccessGuard } from "@/hooks/useWorkspaceAccessGuard";

export default function WorkspaceLayout() {
	useWorkspaceAccessGuard();
	const isChat = useMatch("/workspaces/:workspaceSlug/soc-chat") !== null;
	const { openNotificationPanel, setNotificationPanelOpen } = useSocket();
	const notificationsOpen = openNotificationPanel === "drawer";
	const closeNotifications = useCallback(
		() => setNotificationPanelOpen("drawer", false),
		[setNotificationPanelOpen],
	);
	useEffect(() => closeNotifications, [closeNotifications]);
	const mainLayout = isChat ? "flex flex-col overflow-hidden" : notificationsOpen ? "overflow-hidden" : "overflow-y-auto";

	return (
		<div className={`flex overflow-hidden bg-page font-sans text-text ${isChat ? "h-dvh" : "h-screen"}`}>

			<WorkspaceSidebar isNotificationsOpen={notificationsOpen} />

			<div inert={notificationsOpen} className="relative flex min-w-0 flex-1 flex-col overflow-hidden">

				<div className="
                    pointer-events-none absolute -right-[160px]
                    -top-[120px] z-0 h-[420px] w-[520px] rounded-full
                    bg-[radial-gradient(circle,#6d28d933,#2563eb22_55%,transparent_72%)] blur-[40px]
                " />

				<WorkspaceTopbar />

				<main className={`z-10 min-h-0 flex-1 ${mainLayout}`}>
					<div className={isChat
						? "flex min-h-0 min-w-0 flex-1 flex-col p-2.5 sm:p-4 xl:px-6"
						: "px-8 pb-[60px] pt-[36px] max-[860px]:px-4 max-[860px]:pb-[50px] max-[860px]:pt-[26px]"
					}>
						<Outlet />
					</div>
				</main>
			</div>

			{notificationsOpen && <NotificationFeedDrawer onClose={closeNotifications} />}
		</div>
	);
}
