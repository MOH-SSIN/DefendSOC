import { ArrowRight, Pencil, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { Workspace } from "../types/workspace.types";

interface WorkspaceCardProps {
	workspace: Workspace;
	onDelete: () => void;
	onEdit: () => void;
	onViewDetails: (workspaceId: string) => void;
	isDeleting: boolean;
}

const roleStyles = {
	OWNER: {
		badge: "border-[#ffa62b]/45 bg-[#ffa62b]/15 text-[#ffa62b]",
		glow: "bg-[#ffa62b]",
	},
	SOC_ADMIN: {
		badge: "border-[#a78bfa]/45 bg-[#a78bfa]/15 text-[#a78bfa]",
		glow: "bg-[#a78bfa]",
	},
	ANALYST: {
		badge: "border-[#38bdf8]/45 bg-[#38bdf8]/15 text-[#38bdf8]",
		glow: "bg-[#38bdf8]",
	},
} as const;

function WorkspaceCard({ workspace, onDelete, onEdit, onViewDetails, isDeleting }: WorkspaceCardProps) {

	const navigate = useNavigate();
	const role = workspace.members[0].role;
	const status = workspace.members[0]?.status;
	const isDisabled = status === "DISABLED";

	const style = roleStyles[role];

	return (
		<div
				onClick={() => {
					if (!isDisabled) {
						onViewDetails(workspace.id);
					}
				}}
				className={`
					group relative flex min-h-[230px] flex-col gap-3
					overflow-hidden rounded-[18px] border p-[22px]
					shadow-[0_18px_50px_rgba(2,3,15,0.5)]
					transition duration-200
					${
						isDisabled
						? "cursor-pointer border-white/[0.05] bg-[#10111d] opacity-60 grayscale"
						: "cursor-pointer border-white/[0.08] \
							bg-[linear-gradient(160deg,rgba(255,255,255,0.045),rgba(255,255,255,0.012)),#0b0c24] \
							hover:-translate-y-0.5 hover:border-[#6d8cff]/40 \
							hover:shadow-[0_24px_60px_rgba(2,3,15,0.7),0_0_40px_rgba(59,130,246,0.13)]"
					}
				`}
		>
			{/* Soft glow colored by role */}
			<div
				aria-hidden="true"
				className={`pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full opacity-25 blur-3xl ${style.glow}`}
			/>

			{/* Role badge */}
			<div className="relative flex items-center gap-2">
				<span
					className={`rounded-full border px-3 py-1 text-[11px] font-bold tracking-[0.08em] ${style.badge}`}
				>
					{role ?? "NO ROLE"}
				</span>

				{isDisabled && (
					<span className="
						rounded-full border border-[#9ca3af]/30
						bg-[#9ca3af]/10 px-3 py-1 text-[11px]
						font-bold tracking-wide text-[#9ca3af]
					">
					DISABLED
					</span>
				)}
			</div>

			{/* Name */}
			<h2 className="relative text-[21px] font-semibold leading-tight tracking-tight text-white">
				{workspace.name}
			</h2>

			{/* Description */}
			<p className="relative line-clamp-3 text-[14.5px] leading-relaxed text-[#9aa0c3]">
				{workspace.description || "No description"}
			</p>

			{/* Footer */}
			<div className="relative mt-auto flex items-center justify-between pt-1">
				<div className="flex gap-2">
					{!isDisabled && role === "OWNER" && (
        				<>
							<button
								type="button"
								aria-label="Edit workspace"
								onClick={(e) => {
									e.stopPropagation();
									onEdit();
								}}
								className="
									grid h-[34px] w-[34px] place-items-center rounded-[9px]
									border border-white/[0.08] bg-[#0a0b22] text-[#8d9bd0]
									transition-colors
									hover:border-[#6d8cff]/40 hover:bg-[#3b82f6]/15 hover:text-[#cfe0ff]
								"
							>
								<Pencil size={16} />
							</button>

							<button
								type="button"
								aria-label="Delete workspace"
								onClick={(e) => {
									e.stopPropagation();
									onDelete();
								}}
								disabled={isDeleting}
								className="
									grid h-[34px] w-[34px] place-items-center rounded-[9px]
									border border-white/[0.08] bg-[#0a0b22] text-[#8d9bd0]
									transition-colors
									hover:border-[#ff4d5e]/45 hover:bg-[#ff4d5e]/10 hover:text-[#ff8a95]
								"
							>
								<Trash2 size={16} />
							</button>
						</>
					)}
				</div>

				<button
					type="button"
					disabled={isDisabled}
					onClick={(e) => {
						e.stopPropagation();
						navigate(`/workspaces/${encodeURIComponent(workspace.slug)}/dashboard`);
					}}
					className="
						flex items-center gap-2.5 text-sm font-semibold text-[#cfe0ff]
						transition-colors
						disabled:cursor-not-allowed disabled:text-[#777b8d]
					"
				>
					<span>Go inside</span>
					<ArrowRight
						size={22}
						strokeWidth={2}
						className={`
							text-[#8fa6ff] transition-transform duration-200
							${isDisabled ? "text-[#777b8d]" : "group-hover:translate-x-1"}
						`}
					/>
				</button>
			</div>
		</div>
	);
}

export default WorkspaceCard;