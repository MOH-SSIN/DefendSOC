import { NavLink, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { workspaceNavigation } from "@/features/workspace/navigation/workspace-navigation";
import { rolePermissions } from "@/features/workspace/navigation/role-permissions";
import { useWorkspace } from "@/hooks/useWorkspace";

const linkBaseClasses =
	"relative flex items-center gap-3 \
    rounded-[11px] px-3 py-[11px] font-medium \
    transition-colors max-[860px]:justify-center";


const activeClasses =
	"bg-gradient-to-r from-[#3b82f633] to-[#8b5cf61a] \
    text-white shadow-[inset_0_0_0_1px_#6d8cff33,0_10px_30px_#3b82f61f] \
    before:absolute before:-left-[14px] before:top-[9px] before:bottom-[9px] \
    before:w-[3px] before:rounded-full before:bg-[#3b82f6] before:shadow-[0_0_12px_#3b82f6]";


const inactiveClasses =
	"text-[#9aa0c3] hover:bg-white/[0.04] hover:text-white";

export default function WorkspaceSidebar() {
	const workspace = useWorkspace();
	const workspaceName = workspace.name;
	const role = workspace.members[0].role;

	const visibleNavigation = workspaceNavigation.filter((item) =>
		rolePermissions[role].includes(item.path)
	);

	return (
		<aside className="
            relative flex h-screen w-[250px] shrink-0
            flex-col overflow-hidden border-r border-white/[0.08]
            bg-[#070818] px-[14px] py-[22px] max-[860px]:w-[72px]
            max-[860px]:px-[10px] max-[860px]:py-[18px]
        ">

			<div className="
                pointer-events-none absolute -bottom-[120px]
                -left-[120px] h-[300px] w-[300px] rounded-full
                bg-[radial-gradient(circle,#6d28d940,#2563eb25_60%,transparent_72%)] blur-[30px]
            " />

			{/* Workspace information */}
			<div className="
                relative mb-3 border-b border-white/[0.08] px-3 
                pb-5 pt-1 max-[860px]:px-0 max-[860px]:pb-[14px]
            ">

				<small className="
                    block text-[11px] font-semibold uppercase
                    tracking-[0.14em] text-[#6b73a8] max-[860px]:hidden
                ">
					Workspace
				</small>

				<h2 className="
                    my-2 text-xl font-bold leading-tight tracking-tight 
                    text-[#e9ecff] max-[860px]:my-0 
                    max-[860px]:text-center max-[860px]:text-[13px]
                ">
					{workspaceName}
				</h2>

			</div>

			<nav aria-label="Workspace navigation" className="relative grid gap-1">

				{visibleNavigation.map((item) => {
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
							<Icon
								size={20}
								strokeWidth={1.7}
								className="shrink-0"
							/>

							<span className="max-[860px]:hidden">
								{item.label}
							</span>
						</NavLink>
					);
				})}

			</nav>

			{/* Bottom navigation */}
			<div className="relative mt-auto border-t border-white/[0.08] pt-[14px]">

				<Link
					to="/workspaces"
					className="
                        flex items-center gap-3 rounded-[11px]
                        px-3 py-[11px] text-[15px] font-medium text-[#9aa0c3]
                        transition-colors hover:bg-white/[0.04]
                        hover:text-white max-[860px]:justify-center max-[860px]:px-3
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
