import Avatar from "@/components/ui/Avatar";
import { useAuth } from "@/hooks/useAuth";
import GlobalUserSearch from "@/features/global/components/GlobalUserSearch";
import { NotificationBell } from "@/features/global/notifications/components/NotificationBell";
import { ChevronRight, House } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useWorkspace } from "@/hooks/useWorkspace";
import { workspaceNavigation } from "@/features/workspace/navigation/workspace-navigation";
import { getWorkspaceRoleLabel } from "@/features/global/workspaces/utils/workspace-role-label";

export default function WorkspaceTopbar() {
	const { user } = useAuth();
	const workspace = useWorkspace();
	const { pathname } = useLocation();
	const role = workspace.members[0].role;
	const currentPage = workspaceNavigation.find(({ path }) =>
		pathname.split("/").includes(path),
	)?.label ?? "Workspace";

	return (
		<header className="
            relative z-20 grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center
            gap-x-[14px] gap-y-2 border-b border-border
            bg-topbar/80 px-8 py-2 backdrop-blur-xl max-[860px]:px-4
            lg:h-[72px] lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:py-0
        ">
			<nav aria-label="Breadcrumb" className="col-start-1 row-start-1 flex min-w-0 items-center gap-2 text-sm lg:max-w-72 xl:max-w-none">
				<Link
					to="/workspaces"
					title="All workspaces"
					className="grid size-8 shrink-0 place-items-center rounded-lg text-text-muted transition hover:bg-white/[0.05] hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
				>
					<House size={15} aria-hidden="true" />
					<span className="sr-only">All workspaces</span>
				</Link>
				<ChevronRight size={14} className="shrink-0 text-text-faint" aria-hidden="true" />
				<Link
					to={`/workspaces/${encodeURIComponent(workspace.slug)}/dashboard`}
					className="max-w-[10rem] truncate font-medium text-text-muted transition hover:text-text sm:max-w-[15rem]"
				>
					{workspace.name}
				</Link>
				<ChevronRight size={14} className="shrink-0 text-text-faint" aria-hidden="true" />
				<span aria-current="page" className="truncate font-semibold text-text">
					{currentPage}
				</span>
			</nav>

			<div className="col-span-2 row-start-2 flex min-w-0 lg:col-span-1 lg:col-start-2 lg:row-start-1">
				<GlobalUserSearch />
			</div>

			{/* Shared global notification state and dropdown */}
			<div className="col-start-2 row-start-1 flex items-center gap-[14px] lg:col-start-3">
				<NotificationBell />
				{/* Current user */}
				<Link to="/profile" aria-label="My profile" className="
                flex items-center gap-[10px] rounded-full
                border border-border bg-card
                py-1 pl-1 pr-[14px] hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-primary max-[860px]:pr-1
            ">

					<Avatar size="sm" />

					<div className="flex flex-col leading-[1.2] max-[860px]:hidden">

						<span className="text-sm font-semibold text-text">
							{user?.username}
						</span>

						<span className="text-[11.5px] font-medium text-text-muted">
							{getWorkspaceRoleLabel(role)}
						</span>
					</div>
				</Link>
			</div>
		</header>
	);
}
