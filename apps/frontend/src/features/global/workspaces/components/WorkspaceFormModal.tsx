import { useEffect, useState } from "react";
import { X } from "lucide-react";

import type { SubmitEvent } from "react";

import { createWorkspace, updateWorkspace } from "../services/workspace.service";

import type { Workspace } from "../types/workspace.types";

import { showToast } from "@/components/ui/toast"

type WorkspaceFormMode = "create" | "edit";

interface CreateWorkspaceModalProps {
  mode: WorkspaceFormMode;
  workspace?: Workspace;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

function WorkspaceFormModal({
	mode,
	workspace,
	onClose,
	onSaved,
}: CreateWorkspaceModalProps) {
	const [name, setName] = useState(workspace?.name ?? "");
	const [description, setDescription] = useState(
		workspace?.description ?? ""
	);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		setName(workspace?.name ?? "");
		setDescription(workspace?.description ?? "");
		setError(null);
	}, [workspace]);

	const isEditing = mode === "edit";

	async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
		e.preventDefault();

		const trimmedName = name.trim();

		if (!trimmedName) {
			setError("Workspace name is required.");
			return;
		}

		try {
			setLoading(true);
			setError(null);

			if (isEditing && workspace) {
				await updateWorkspace(workspace.id, {
					name: trimmedName,
					description: description.trim() || null,
				});

				showToast.success("Workspace updated successfully.");
			} else {
				await createWorkspace({
					name: trimmedName,
					description: description.trim() || null,
				});

				showToast.success("Workspace created successfully.");
			}

			await onSaved();
			onClose();
		} catch (error) {
			setError(
				error instanceof Error ? error.message : "Something went wrong"
			);
		} finally {
			setLoading(false);
		}
	}

	return (
		<div
			className="
                fixed inset-0 z-50 flex items-center
                justify-center bg-black/70 p-4 backdrop-blur-sm
            "
			onMouseDown={(e) => {
				if (e.target === e.currentTarget && !loading) {
					onClose();
				}
			}}
		>
			<div
				role="dialog"
				aria-modal="true"
				aria-labelledby="create-workspace-title"
				className="
                    w-full max-w-[480px] rounded-2xl border
                    border-border bg-modal p-6 shadow-2xl
                "
			>
				<div className="mb-6 flex items-start justify-between">
					<div>
						<h2
							id="create-workspace-title"
							className="text-xl font-semibold text-text"
						>
							{isEditing ? "Edit workspace" : "Create workspace"}
						</h2>

						<p className="mt-1 text-sm text-text-muted">
							{isEditing
								? "Update your workspace information."
								: "Give your new workspace a name and description."}
						</p>
					</div>

					<button
						type="button"
						onClick={onClose}
						disabled={loading}
						aria-label="Close modal"
						className="
                            rounded-lg p-2 text-text-muted transition
                            hover:bg-white/[0.06] hover:text-text disabled:opacity-50
                        "
					>
						<X size={20} />
					</button>
				</div>

				<form onSubmit={handleSubmit} className="space-y-5">
					<div>
						<label
							htmlFor="workspace-name"
							className="mb-2 block text-sm font-medium text-text"
						>
							Workspace name
						</label>

						<input
							id="workspace-name"
							type="text"
							value={name}
							onChange={(e) => setName(e.target.value)}
							minLength={3}
							maxLength={50}
							placeholder="e.g. My SOC Team"
							required
							className="
                                w-full rounded-lg border border-border bg-input
                                px-4 py-3 text-sm text-text outline-none transition
                                placeholder:text-text-faint focus:border-primary
                            "
						/>
					</div>

					<div>
						<label
							htmlFor="workspace-description"
							className="mb-2 block text-sm font-medium text-text"
						>
							Description
							<span className="ml-2 font-normal text-text-faint">
								(optional)
							</span>
						</label>

						<textarea
							id="workspace-description"
							value={description}
							onChange={(e) => setDescription(e.target.value)}
							maxLength={255}
							placeholder="Describe what this workspace is for..."
							rows={4}
							className="
                                w-full resize-none rounded-lg border border-border
                                bg-input px-4 py-3 text-sm text-text outline-none
                                transition placeholder:text-text-faint focus:border-primary
                            "
						/>
						<p className="mt-1 text-right text-xs text-text-faint">
							{description.length}/255
						</p>
					</div>

					{error && (
						<p className="text-sm text-danger-text" role="alert">
							{error}
						</p>
					)}

					<div className="flex justify-end gap-3 pt-2">
						<button
							type="button"
							onClick={onClose}
							disabled={loading}
							className="
                                rounded-lg border border-border px-4 py-2.5
                                text-sm font-medium text-text-muted transition
                                hover:bg-white/[0.05] hover:text-text disabled:opacity-50
                            "
						>
							Cancel
						</button>

						<button
							type="submit"
							disabled={loading || !name.trim()}
							className="
                                rounded-lg bg-primary px-5 py-2.5 text-sm
                                font-semibold text-text transition hover:bg-primary-hover
                                disabled:cursor-not-allowed disabled:opacity-50
                            "
						>
						{loading
						? isEditing
							? "Saving..."
							: "Creating..."
						: isEditing
							? "Save changes"
							: "Create workspace"}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}

export default WorkspaceFormModal;