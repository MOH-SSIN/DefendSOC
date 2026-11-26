import { useEffect, useState } from "react";
import { X } from "lucide-react";

import type { SubmitEvent } from "react";

import { createWorkspace, updateWorkspace } from "../services/workspace.service";

import type { Workspace } from "../types/workspace.types";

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
			} else {
				await createWorkspace({
					name: trimmedName,
					description: description.trim() || null,
				});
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
                    border-white/[0.08] bg-[#0b0c24] p-6 shadow-2xl
                "
			>
				<div className="mb-6 flex items-start justify-between">
					<div>
						<h2
							id="create-workspace-title"
							className="text-xl font-semibold text-white"
						>
							{isEditing ? "Edit workspace" : "Create workspace"}
						</h2>

						<p className="mt-1 text-sm text-[#9aa0c3]">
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
                            rounded-lg p-2 text-[#9aa0c3] transition
                            hover:bg-white/[0.06] hover:text-white disabled:opacity-50
                        "
					>
						<X size={20} />
					</button>
				</div>

				<form onSubmit={handleSubmit} className="space-y-5">
					<div>
						<label
							htmlFor="workspace-name"
							className="mb-2 block text-sm font-medium text-white"
						>
							Workspace name
						</label>

						<input
							id="workspace-name"
							type="text"
							value={name}
							onChange={(e) => setName(e.target.value)}
							placeholder="e.g. My SOC Team"
							required
							className="
                                w-full rounded-lg border border-white/[0.1] bg-[#070818]
                                px-4 py-3 text-sm text-white outline-none transition
                                placeholder:text-[#555d83] focus:border-[#3b82f6]
                            "
						/>
					</div>

					<div>
						<label
							htmlFor="workspace-description"
							className="mb-2 block text-sm font-medium text-white"
						>
							Description
							<span className="ml-2 font-normal text-[#6b73a8]">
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
                                w-full resize-none rounded-lg border border-white/[0.1]
                                bg-[#070818] px-4 py-3 text-sm text-white outline-none
                                transition placeholder:text-[#555d83] focus:border-[#3b82f6]
                            "
						/>
						<p className="mt-1 text-right text-xs text-[#6b73a8]">
							{description.length}/255
						</p>
					</div>

					{error && (
						<p className="text-sm text-[#ff7b88]" role="alert">
							{error}
						</p>
					)}

					<div className="flex justify-end gap-3 pt-2">
						<button
							type="button"
							onClick={onClose}
							disabled={loading}
							className="
                                rounded-lg border border-white/[0.1] px-4 py-2.5
                                text-sm font-medium text-[#9aa0c3] transition
                                hover:bg-white/[0.05] hover:text-white disabled:opacity-50
                            "
						>
							Cancel
						</button>

						<button
							type="submit"
							disabled={loading || !name.trim()}
							className="
                                rounded-lg bg-[#3b82f6] px-5 py-2.5 text-sm
                                font-semibold text-white transition hover:bg-[#2563eb]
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