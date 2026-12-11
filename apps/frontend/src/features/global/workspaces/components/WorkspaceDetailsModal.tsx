import { useEffect, useState } from "react";
import { X, CalendarDays, UserRound, Mail } from "lucide-react";

import { showToast } from "@/components/ui/toast";
import { getWorkspaceDetails } from "../services/workspace.service";
import type { WorkspaceDetails, WorkspaceRole } from "../types/workspace.types";
import { getWorkspaceRoleLabel } from "../utils/workspace-role-label";

interface WorkspaceDetailsModalProps {
	workspaceId: string;
	role?: WorkspaceRole;
	onClose: () => void;
}

const roleBadge = {
	OWNER: "border-role-owner/45 bg-role-owner/15 text-role-owner",
	SOC_ADMIN: "border-role-admin/45 bg-role-admin/15 text-role-admin",
	ANALYST: "border-role-analyst/45 bg-role-analyst/15 text-role-analyst",
} as const;

function WorkspaceDetailsModal({
	workspaceId,
	role,
	onClose,
}: WorkspaceDetailsModalProps) {
	const [workspace, setWorkspace] = useState<WorkspaceDetails | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		let cancelled = false;

		async function fetchDetails() {
			try {
			setLoading(true);

			const data = await getWorkspaceDetails(workspaceId);

			if (!cancelled) {
				setWorkspace(data.workspace);
			}
			} catch (error) {
				if (!cancelled) {
					showToast.error(
						error instanceof Error
							? error.message
							: "Something went wrong",
						"workspace-details-load"
					);
					onClose();
				}
			} finally {
				if (!cancelled) {
					setLoading(false);
				}
			}
		}

	fetchDetails();

	return () => {
	  cancelled = true;
	};
  }, [workspaceId, onClose]);

  const owner = workspace?.members[0]?.user;

  const formattedDate = workspace
	? new Intl.DateTimeFormat("en-GB", {
		day: "numeric",
		month: "long",
		year: "numeric",
	  }).format(new Date(workspace.createdAt))
	: "";

	return (
		<div
			className="
				fixed inset-0 z-50 grid place-items-center p-5
				bg-[#03040e]/80 backdrop-blur-[6px]
			"
			onMouseDown={(e) => {
				if (e.target === e.currentTarget) {
					onClose();
				}
			}}
		>
			<div
				aria-modal="true"
				aria-labelledby="workspace-details-title"
				className="
					relative w-full max-w-[480px] rounded-[20px] border
					border-white/[0.12] bg-modal p-[30px]
					shadow-[0_30px_80px_rgba(0,0,0,0.8)]
				"
			>
				<button
					type="button"
					onClick={onClose}
					aria-label="Close modal"
					className="
						absolute right-4 top-4 grid h-[34px] w-[34px] place-items-center
						rounded-[9px] border border-border bg-card text-text-muted
						transition hover:border-white/20 hover:text-text
					"
				>
					<X size={16} />
				</button>

				{loading ? (
					<p className="py-10 text-center text-sm text-text-muted">
						Loading workspace details...
					</p>
				) : workspace ? (
					<>
						{role && (
							<span
								className={`inline-block rounded-full border px-[11px] py-1 text-[11px] font-bold tracking-[0.08em] ${roleBadge[role]}`}
							>
								{getWorkspaceRoleLabel(role)}
							</span>
						)}

						<h2
							id="workspace-details-title"
							className="mb-[18px] mt-3.5 break-words text-[26px] font-bold leading-tight tracking-tight text-text"
						>
							{workspace.name}
						</h2>

						<p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-text-faint">
							Description
						</p>
						<p className="mb-5 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-text-muted">
							{workspace.description || "No description provided."}
						</p>

						<p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-text-faint">
							Created
						</p>
						<div className="flex items-center gap-[9px] font-medium text-text">
							<CalendarDays size={18} className="text-[#8fa6ff]" />
							{formattedDate}
						</div>

						<div className="mt-6 border-t border-border pt-5">
							<p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-text-faint">
								Workspace owner
							</p>

							{owner ? (
								<div className="space-y-2.5">
									<div className="flex items-center gap-[9px]">
										<UserRound size={18} className="text-[#8fa6ff]" />
										<span className="font-medium text-text">{owner.username}</span>
									</div>

									<div className="flex items-center gap-[9px]">
										<Mail size={18} className="text-[#8fa6ff]" />
										<span className="break-all text-sm text-text-muted">
											{owner.email}
										</span>
									</div>
								</div>
							) : (
								<p className="text-sm text-text-muted">
									Owner information unavailable.
								</p>
							)}
						</div>
					</>
				) : null}
			</div>
		</div>
	);
}

export default WorkspaceDetailsModal;
