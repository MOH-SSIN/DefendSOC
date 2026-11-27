
import { useEffect, useState } from "react";
import { X, CalendarDays, UserRound, Mail } from "lucide-react";

import { getWorkspaceDetails } from "../services/workspace.service";
import type { WorkspaceDetails } from "../types/workspace.types";

interface WorkspaceDetailsModalProps {
	workspaceId: string;
	onClose: () => void;
}

function WorkspaceDetailsModal({
	workspaceId,
	onClose,
}: WorkspaceDetailsModalProps) {
	const [workspace, setWorkspace] = useState<WorkspaceDetails | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;

		async function fetchDetails() {
			try {
			setLoading(true);
			setError(null);

			const data = await getWorkspaceDetails(workspaceId);

			if (!cancelled) {
				setWorkspace(data.workspace);
			}
			} catch (error) {
				if (!cancelled) {
					setError(
					error instanceof Error
						? error.message
						: "Something went wrong"
					);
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
  }, [workspaceId]);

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
		fixed inset-0 z-50 flex items-center justify-center
		bg-black/70 p-4 backdrop-blur-sm
	  "
	  onMouseDown={(e) => {
		if (e.target === e.currentTarget) {
		  onClose();
		}
	  }}
	>
	  <div
		role="dialog"
		aria-modal="true"
		aria-labelledby="workspace-details-title"
		className="
		  w-full max-w-[520px] rounded-2xl border
		  border-border bg-modal p-6 shadow-2xl
		"
	  >
		<div className="mb-6 flex items-start justify-between">
		  <div>
			<h2
			  id="workspace-details-title"
			  className="text-xl font-semibold text-text"
			>
			  Workspace details
			</h2>

			<p className="mt-1 text-sm text-text-muted">
			  Information about this workspace.
			</p>
		  </div>

		  <button
			type="button"
			onClick={onClose}
			aria-label="Close modal"
			className="
			  rounded-lg p-2 text-text-muted transition
			  hover:bg-white/[0.06] hover:text-text
			"
		  >
			<X size={20} />
		  </button>
		</div>

		{loading ? (
		  <p className="py-10 text-center text-sm text-text-muted">
			Loading workspace details...
		  </p>
		) : error ? (
		  <p className="py-6 text-sm text-danger-text" role="alert">
			{error}
		  </p>
		) : workspace ? (
		  <div className="space-y-6">
			<div>
			  <p className="mb-2 text-xs font-medium uppercase tracking-wider text-text-faint">
				Workspace name
			  </p>

			  <h3 className="text-lg font-semibold text-text">
				{workspace.name}
			  </h3>
			</div>

			<div>
			  <p className="mb-2 text-xs font-medium uppercase tracking-wider text-text-faint">
				Description
			  </p>

			  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-text-muted">
				{workspace.description || "No description provided."}
			  </p>
			</div>

			<div>
			  <p className="mb-3 text-xs font-medium uppercase tracking-wider text-text-faint">
				Created
			  </p>

			  <div className="flex items-center gap-3 text-sm text-text-muted">
				<CalendarDays size={17} className="text-text-faint" />
				{formattedDate}
			  </div>
			</div>

			<div className="border-t border-border pt-5">
			  <p className="mb-4 text-xs font-medium uppercase tracking-wider text-text-faint">
				Workspace owner
			  </p>

			  {owner ? (
				<div className="space-y-3">
				  <div className="flex items-center gap-3">
					<UserRound
					  size={17}
					  className="text-text-faint"
					/>
					<span className="text-sm text-text">
					  {owner.username}
					</span>
				  </div>

				  <div className="flex items-center gap-3">
					<Mail
					  size={17}
					  className="text-text-faint"
					/>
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
		  </div>
		) : null}
	  </div>
	</div>
  );
}

export default WorkspaceDetailsModal;
