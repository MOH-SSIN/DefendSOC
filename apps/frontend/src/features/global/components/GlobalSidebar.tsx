import { NavLink, useNavigate } from "react-router-dom";
import {
	LayoutDashboard,
	MessageSquare,
	UserRoundCog,
	LogOut,
	Mail,
	Bell,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { RefObject } from "react";

import Logo from "@/components/ui/Logo";
import { useAuth } from "@/hooks/useAuth";
import { useSocket } from "@/hooks/useSocket";
import { getMyPendingInvitations } from "@/features/global/invitations/services/invitation.service";
import {
	isChatMessageNotification,
	extractSenderUsernameFromNotification,
} from "@/features/global/notifications/utils/groupNotifications";
import { showToast } from "@/components/ui/toast";

const navigationItems = [
	{
		label: "Workspaces",
		path: "/workspaces",
		icon: LayoutDashboard,
	},
	{
		label: "Friends & DMs",
		path: "/friends-dms",
		icon: MessageSquare,
	},
	{
		label: "Invitations",
		path: "/invitations",
		icon: Mail,
	},
];

const linkBaseClasses =
	"relative flex items-center gap-3 rounded-[11px] px-3 py-[11px] \
    font-medium transition-colors max-[860px]:justify-center";


const activeClasses =
	"bg-gradient-to-r from-[#3b82f633] to-[#8b5cf61a] text-text \
    shadow-[inset_0_0_0_1px_#6d8cff33,0_10px_30px_#3b82f61f] \
    before:absolute before:-left-[14px] before:top-[9px] before:bottom-[9px] \
    before:w-[3px] before:rounded-full before:bg-primary before:shadow-[0_0_12px_#3b82f6]";


const inactiveClasses =
	"text-text-muted hover:bg-white/[0.04] hover:text-text";

export default function GlobalSidebar({
	onOpenNotifications,
	isNotificationsOpen,
	notificationTriggerRef,
}: {
	onOpenNotifications: () => void;
	isNotificationsOpen: boolean;
	notificationTriggerRef: RefObject<HTMLButtonElement | null>;
}) {
	const navigate = useNavigate();
	const { logout } = useAuth();
	const { notifications, notificationBadgeCount } = useSocket();
	const [pendingInvitationCount, setPendingInvitationCount] = useState(0);

	const refreshPendingInvitations = useCallback(async () => {
		try {
			const response = await getMyPendingInvitations();
			setPendingInvitationCount(response.count ?? response.invitations.length);
		} catch (error) {
			console.error("Failed to load pending invitation count:", error);
		}
	}, []);

	useEffect(() => {
		void refreshPendingInvitations();
		window.addEventListener("defendsoc:invitations-updated", refreshPendingInvitations);
		return () => window.removeEventListener("defendsoc:invitations-updated", refreshPendingInvitations);
	}, [refreshPendingInvitations]);

	const unreadMessageSenders = useMemo(() => {
		const senders = new Set<string>();
		for (const notification of notifications) {
			if (notification.isRead || notification.workspaceId || !isChatMessageNotification(notification)) continue;
			const senderId = notification.senderId ?? notification.sender?.id;
			const senderUsername = extractSenderUsernameFromNotification(notification)?.toLowerCase();
			const senderKey = senderId ? `id:${senderId}` : senderUsername ? `username:${senderUsername}` : `notification:${notification.id}`;
			senders.add(senderKey);
		}
		return senders.size;
	}, [notifications]);

	const handleLogout = async () => {
		try {
			await logout();
			navigate("/login");
		} catch {
			showToast.error("Logout failed. Please try again.");
		}
	};

	return (
		<aside inert={isNotificationsOpen} className="
            relative flex h-screen w-62.5 shrink-0 flex-col overflow-hidden
            bg-sidebar border-r border-border px-[14px] py-[22px]
            max-[860px]:w-[72px] max-[860px]:px-[10px]
        ">
			<div className="
                pointer-events-none absolute -bottom-[120px]
                -left-[120px] h-[300px] w-[300px] rounded-full 
                bg-[radial-gradient(circle,#6d28d940,#2563eb25_60%,transparent_72%)] blur-[30px]
            " />

			<NavLink to="/" className="pb-[26px]">
				<Logo />
			</NavLink>

			<nav className="relative grid gap-1" aria-label="Main navigation">
				{navigationItems.map((item) => {
					const Icon = item.icon;

					return (
						<NavLink
							key={item.path}
							to={item.path}
							end
							className={({ isActive }) =>
								`${linkBaseClasses} ${isActive ? activeClasses : inactiveClasses}`
							}
						>
							<Icon size={20} className="shrink-0" />
							<span className="max-[860px]:hidden">
								{item.label}
							</span>
							{((item.path === "/friends-dms" && unreadMessageSenders > 0) ||
								(item.path === "/invitations" && pendingInvitationCount > 0)) && (
								<span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white max-[860px]:absolute max-[860px]:top-1 max-[860px]:right-1">
									{item.path === "/friends-dms"
										? unreadMessageSenders
										: pendingInvitationCount}
								</span>
							)}
						</NavLink>
					)
				})}
			</nav>

			<div className="relative mt-auto grid gap-1 border-t border-border pt-[14px]">
				<NavLink
					to="/account"
					className={({ isActive }) =>
						`${linkBaseClasses} ${isActive ? activeClasses : inactiveClasses}`
					}
				>
					<UserRoundCog size={20} className="shrink-0" />
					<span className="max-[860px]:hidden">Account</span>
				</NavLink>

				<button
					id="all-notifications-trigger"
					ref={notificationTriggerRef}
					type="button"
					onClick={onOpenNotifications}
					aria-haspopup="dialog"
					aria-expanded={isNotificationsOpen}
					aria-label={`All Notifications${notificationBadgeCount > 0 ? `, ${notificationBadgeCount} new` : ""}`}
					className={`${linkBaseClasses} ${isNotificationsOpen ? activeClasses : inactiveClasses}`}
				>
					<Bell size={20} className="shrink-0" aria-hidden="true" />
					<span className="max-[860px]:hidden">All Notifications</span>
					{notificationBadgeCount > 0 && (
						<span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white max-[860px]:absolute max-[860px]:top-1 max-[860px]:right-1">
								{notificationBadgeCount}
						</span>
					)}
				</button>

				<button
					type="button"
					onClick={handleLogout}
					className="
                        flex items-center gap-3 rounded-[11px] px-3 py-[11px] text-left
                        font-medium text-text-muted transition-colors hover:bg-white/[0.04]
                        hover:text-danger-text max-[860px]:justify-center
                    "
				>
					<LogOut size={20}/>
					<span className="max-[860px]:hidden">Log out</span>
				</button>
			</div>
		</aside>
	);
}
