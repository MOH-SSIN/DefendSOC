import { Outlet, useLocation } from "react-router-dom";

import GlobalSidebar from "@/features/global/components/GlobalSidebar";
import GlobalTopbar from "@/features/global/components/GlobalTopbar";

const FULL_VIEWPORT_ROUTES = ["/friends-dms", "/dm", "/soc-chat"];

export default function GlobalLayout() {
	const { pathname } = useLocation();
	const isFullViewport = FULL_VIEWPORT_ROUTES.some(
		(route) => pathname === route || pathname.startsWith(`${route}/`),
	);

	return (
		<div
			className="
				flex h-dvh overflow-hidden
				bg-page font-sans text-text
			"
		>
			<GlobalSidebar />

			<div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
				<div
					className="
						pointer-events-none absolute -right-[160px]
						-top-[120px] z-0 h-[420px] w-[520px] rounded-full
						bg-[radial-gradient(circle,#6d28d933,#2563eb22_55%,transparent_72%)] blur-[40px]
					"
				/>

				<GlobalTopbar />

				{isFullViewport ? (
					<main className="z-10 flex min-h-0 flex-1 flex-col overflow-hidden p-4 md:p-6">
						<Outlet />
					</main>
				) : (
					<main className="z-10 min-h-0 flex-1 overflow-y-auto">
						<div
							className="
								px-8 pb-[60px] pt-[36px] max-[860px]:px-4
								max-[860px]:pb-[50px] max-[860px]:pt-[26px]
							"
						>
							<Outlet />
						</div>
					</main>
				)}
			</div>
		</div>
	);
}