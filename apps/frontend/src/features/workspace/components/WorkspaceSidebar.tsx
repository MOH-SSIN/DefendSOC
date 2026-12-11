import { NavLink, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import SidebarNotificationsButton from "@/features/global/notifications/components/SidebarNotificationsButton";
import AlertSidebarBadges from "@/features/workspace/alerts/components/AlertSidebarBadges";
import { workspaceNavigation } from "@/features/workspace/navigation/workspace-navigation";
import { rolePermissions } from "@/features/workspace/navigation/role-permissions";
import { useWorkspaceChatUnreadCount } from "@/features/workspace/soc-chat/hooks/useWorkspaceChatUnreadCount";
import { useAuth } from "@/hooks/useAuth";
import { useWorkspace } from "@/hooks/useWorkspace";

const linkBaseClasses =
	"relative flex items-center gap-3 \
    rounded-[11px] px-3 py-[11px] font-medium \
    transition-colors max-[860px]:justify-center";


const activeClasses =
	"bg-gradient-to-r from-[#3b82f633] to-[#8b5cf61a] \
    text-text shadow-[inset_0_0_0_1px_#6d8cff33,0_10px_30px_#3b82f61f] \
    before:absolute before:-left-[14px] before:top-[9px] before:bottom-[9px] \
    before:w-[3px] before:rounded-full before:bg-primary before:shadow-[0_0_12px_#3b82f6]";


const inactiveClasses =
	"text-text-muted hover:bg-white/[0.04] hover:text-text";

export default function WorkspaceSidebar({ isNotificationsOpen }: { isNotificationsOpen: boolean }) {
	const workspace = useWorkspace();
	const workspaceName = workspace.name;
	const role = workspace.members[0].role;
	const { user } = useAuth();
	const chatUnreadCount = useWorkspaceChatUnreadCount(workspace.id, user?.id);

	const visibleNavigation = workspaceNavigation.filter((item) =>
		rolePermissions[role].includes(item.path)
	);

	return (
		<aside inert={isNotificationsOpen} className="
            relative flex h-full w-[250px] shrink-0
            flex-col overflow-hidden border-r border-border
            bg-sidebar px-[14px] py-[22px] max-[860px]:w-[72px]
            max-[860px]:px-[10px] max-[860px]:py-[18px]
        ">

			<div className="
                pointer-events-none absolute -bottom-[120px]
                -left-[120px] h-[300px] w-[300px] rounded-full
                bg-[radial-gradient(circle,#6d28d940,#2563eb25_60%,transparent_72%)] blur-[30px]
            " />

			{/* Workspace information */}
			<div className="
                relative mb-3 border-b border-border px-3 
                pb-5 pt-1 max-[860px]:px-0 max-[860px]:pb-[14px]
            ">

				<small className="
                    block text-[11px] font-semibold uppercase
                    tracking-[0.14em] text-text-faint max-[860px]:hidden
                ">
					Workspace
				</small>

				<h2 className="
                    my-2 text-xl font-bold leading-tight tracking-tight 
                    text-text max-[860px]:my-0 
                    max-[860px]:text-center max-[860px]:text-[13px]
                ">
					{workspaceName}
				</h2>

			</div>

			<nav aria-label="Workspace navigation" className="relative grid gap-1">

				{visibleNavigation.map((item) => {
					const Icon = item.icon;
					const unreadCount = item.path === "soc-chat" ? chatUnreadCount : 0;
					const unreadLabel = `${unreadCount} unread ${unreadCount === 1 ? "message" : "messages"}`;

					return (
						<div key={item.path} className="relative">
							<NavLink
								to={item.path}
								end
								aria-label={unreadCount > 0 ? `${item.label}, ${unreadLabel}` : item.label}
								className={({ isActive }) =>
									`${linkBaseClasses} ${isActive ? activeClasses : inactiveClasses}`
								}
							>
								<Icon
									size={20}
									strokeWidth={1.7}
									className="shrink-0"
								/>
	
								<span className="max-[860px]:hidden">
									{item.label}
								</span>
								{unreadCount > 0 && (
									<span
										aria-hidden="true"
										title={unreadLabel}
										className="ml-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full border border-cyan-400/20 bg-cyan-950 px-1.5 font-mono text-[10px] leading-none font-semibold tabular-nums text-cyan-300 max-[860px]:absolute max-[860px]:top-0.5 max-[860px]:right-0.5"
									>
										{unreadCount > 99 ? "99+" : unreadCount}
									</span>
								)}
							</NavLink>
							{item.path === "alerts" && <AlertSidebarBadges />}
						</div>
					);
				})}

			</nav>

			{/* Bottom navigation */}
			<div className="relative mt-auto grid gap-1 border-t border-border pt-[14px]">
				<SidebarNotificationsButton
					className={`${linkBaseClasses} ${isNotificationsOpen ? activeClasses : inactiveClasses}`}
				/>

				<Link
					to="/workspaces"
					className="
                        flex items-center gap-3 rounded-[11px]
                        px-3 py-[11px] text-[15px] font-medium text-text-muted
                        transition-colors hover:bg-white/[0.04]
                        hover:text-text max-[860px]:justify-center max-[860px]:px-3
                    "
				>
					<ArrowLeft size={20} strokeWidth={1.7} />

					<span className="max-[860px]:hidden">
						Back to home
					</span>
				</Link>
			</div>
		</aside>
	);
}
