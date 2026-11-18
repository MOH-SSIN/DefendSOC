import { useEffect, useState } from "react";

import { getWorkspaces, deleteWorkspace } from "../services/workspace.service";

import type { Workspace } from "../types/workspace.types";

import WorkspaceCard from "../components/WorkspaceCard";
import AddWorkspaceCard from "../components/AddWorkspaceCard";
import WorkspaceFormModal from "../components/WorkspaceFormModal";
import WorkspaceDetailsModal from "../components/WorkspaceDetailsModal";

import ConfirmDialog from "@/components/ui/ConfirmDialog";

function WorkspacesPage() {
	const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [isModalOpen, setIsModalOpen] = useState(false);
	const [workspaceToEdit, setWorkspaceToEdit] =
	useState<Workspace | null>(null);
	const [deletingWorkspaceId, setDeletingWorkspaceId] = useState<string | null>(null);
	const [deleteError, setDeleteError] = useState<string | null>(null);
	const [workspaceToDelete, setWorkspaceToDelete] =
    useState<Workspace | null>(null);
	const [selectedWorkspaceId, setSelectedWorkspaceId] =
	useState<string | null>(null);

	async function fetchWorkspaces() {
		try {
			setError(null);

			const data = await getWorkspaces();

			setWorkspaces(data.workspaces);
		} catch (error) {
			setError(
				error instanceof Error ? error.message : "Something went wrong"
			);
		}
	}

	async function handleWorkspaceDelete(workspaceId: string) {

		try {
			setDeleteError(null);
			setDeletingWorkspaceId(workspaceId);

			await deleteWorkspace(workspaceId);

			setWorkspaces((currentWorkspaces) =>
				currentWorkspaces.filter(
					(workspace) => workspace.id !== workspaceId
				)
			);
		} catch (error) {
			setDeleteError(
				error instanceof Error ? error.message : "Something went wrong"
			);
		} finally {
			setDeletingWorkspaceId(null);
		}
	}

	useEffect(() => {
		async function loadWorkspaces() {
			try {
				setLoading(true);
				await fetchWorkspaces();
			} finally {
				setLoading(false);
			}
		}

		loadWorkspaces();
	}, []);

	async function handleWorkspaceCreated() {
		await fetchWorkspaces();
	}

	function handleEditWorkspace(workspace: Workspace) {
		setWorkspaceToEdit(workspace);
	}

	async function handleWorkspaceUpdated() {
		await fetchWorkspaces();
	}

	if (loading) {
		return <p className="p-8 text-[#9aa0c3]">Loading workspaces...</p>;
	}

	if (error) {
		return <p className="p-8 text-[#ff7b88]">Error: {error}</p>;
	}

	return (
		<div className="p-8">
			<p className="text-[13px] text-[#6b73a8]">Workspaces</p>
			<h1 className="
                mb-1.5 mt-1 text-[34px] font-bold 
                leading-tight tracking-tight text-white
            ">
				My workspaces
			</h1>
			<p className="mb-6 text-[#9aa0c3]">
				Select a workspace to open its SOC console, or create a new one.
			</p>

			{deleteError && (
				<p className="mb-4 text-sm text-[#ff7b88]">
					{deleteError}
				</p>
			)}

			<div className="grid grid-cols-[repeat(auto-fill,minmax(290px,1fr))] gap-[22px]">
				{workspaces.map((workspace) => (
					<WorkspaceCard
						key={workspace.id}
						workspace={workspace}
						onDelete={() => setWorkspaceToDelete(workspace)}
						onEdit={() => handleEditWorkspace(workspace)}
						onViewDetails={(workspaceId) => setSelectedWorkspaceId(workspaceId)}
						isDeleting={deletingWorkspaceId === workspace.id}
					/>
				))}
				<AddWorkspaceCard onClick={() => setIsModalOpen(true)} />
			</div>

			{isModalOpen && (
				<WorkspaceFormModal
					mode="create"
					onClose={() => setIsModalOpen(false)}
					onSaved={handleWorkspaceCreated}
				/>
			)}

			{workspaceToEdit && (
				<WorkspaceFormModal
					mode="edit"
					workspace={workspaceToEdit}
					onClose={() => setWorkspaceToEdit(null)}
					onSaved={handleWorkspaceUpdated}
				/>
			)}

			<ConfirmDialog
				isOpen={workspaceToDelete !== null}
				title="Delete workspace?"
				message={`Are you sure you want to delete "${workspaceToDelete?.name}"? This action cannot be undone.`}
				confirmText="Delete workspace"
				loading={deletingWorkspaceId !== null}
				onCancel={() => setWorkspaceToDelete(null)}
				onConfirm={async () => {
					if (!workspaceToDelete) return;

					await handleWorkspaceDelete(workspaceToDelete.id);
					setWorkspaceToDelete(null);
				}}
			/>

			{selectedWorkspaceId && (
				<WorkspaceDetailsModal
					workspaceId={selectedWorkspaceId}
					onClose={() => setSelectedWorkspaceId(null)}
				/>
			)}
		</div>
	);
}

export default WorkspacesPage;