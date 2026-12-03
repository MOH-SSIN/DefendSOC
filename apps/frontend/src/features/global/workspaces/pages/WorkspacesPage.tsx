import { useCallback, useEffect, useMemo, useState } from "react";

import { getWorkspaces, deleteWorkspace } from "../services/workspace.service";

import type { Workspace } from "../types/workspace.types";

import { showToast } from "@/components/ui/toast"

import WorkspaceCard from "../components/WorkspaceCard";
import AddWorkspaceCard from "../components/AddWorkspaceCard";
import WorkspaceFormModal from "../components/WorkspaceFormModal";
import WorkspaceDetailsModal from "../components/WorkspaceDetailsModal";

import ConfirmDialog from "@/components/ui/ConfirmDialog";
import SearchBar from "@/components/ui/SearchBar";
import FilterDropdown from "@/components/ui/FilterDropdown";

const roleOptions = [
	{ label: "All", value: "ALL" },
	{ label: "SOC Admin", value: "SOC_ADMIN" },
	{ label: "Owner", value: "OWNER" },
	{ label: "Analyst", value: "ANALYST" },
];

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
	const [search, setSearch] = useState("");
	const [roleFilter, setRoleFilter] = useState("ALL");

	const fetchWorkspaces = useCallback(async () => {
		try {
			setError(null);

			const data = await getWorkspaces();

			setWorkspaces(data.workspaces);
		} catch (error) {
			setError(
				error instanceof Error ? error.message : "Something went wrong"
			);
		}
	}, []);

	async function handleWorkspaceDelete(workspaceId: string) {
		try {
			setDeleteError(null);
			setDeletingWorkspaceId(workspaceId);

			await deleteWorkspace(workspaceId);

			showToast.success("Workspace deleted successfully.");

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
	}, [fetchWorkspaces]);

	useEffect(() => {
		const handleWorkspacesUpdated = () => {
			void fetchWorkspaces();
		};

		window.addEventListener(
			"defendsoc:workspaces-updated",
			handleWorkspacesUpdated
		);
		return () => {
			window.removeEventListener(
				"defendsoc:workspaces-updated",
				handleWorkspacesUpdated
			);
		};
	}, [fetchWorkspaces]);

	const filteredWorkspaces = useMemo(() => {
		const query = search.trim().toLowerCase();

		return workspaces.filter((workspace) => {
			const role = workspace.members[0]?.role;
			const matchesRole = roleFilter === "ALL" || role === roleFilter;
			const matchesName = workspace.name.toLowerCase().includes(query);

			return matchesRole && matchesName;
		});
	}, [workspaces, search, roleFilter]);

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
		return <p className="p-8 text-text-muted">Loading workspaces...</p>;
	}

	if (error) {
		return <p className="p-8 text-danger-text">Error: {error}</p>;
	}

	return (
		<div>
			<h1 className="
                mb-1.5 mt-1 text-[34px] font-bold 
                leading-tight tracking-tight text-text
            ">
				My workspaces
			</h1>
			<p className="mb-6 text-text-muted">
				Select a workspace to open its SOC console, or create a new one.
			</p>

			{workspaces.length > 0 && (
				<div className="mb-6 flex flex-wrap items-center gap-3.5 rounded-2xl border border-border bg-card p-3">
					<SearchBar
						value={search}
						onChange={setSearch}
						placeholder="Search workspaces by name"
						className="min-w-[220px] flex-1"
					/>

					<FilterDropdown
						label="Role"
						value={roleFilter}
						options={roleOptions}
						onChange={setRoleFilter}
					/>
				</div>
			)}

			{deleteError && (
				<p className="mb-4 text-sm text-danger-text">
					{deleteError}
				</p>
			)}

			{workspaces.length > 0 && filteredWorkspaces.length === 0 && (
				<p className="mb-6 text-center text-text-muted">
					No workspaces match your filters.
				</p>
			)}

			<div className="grid grid-cols-[repeat(auto-fill,minmax(290px,1fr))] gap-[22px]">
				{filteredWorkspaces.map((workspace) => (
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
					role={
						workspaces.find((w) => w.id === selectedWorkspaceId)?.members[0]
							?.role
					}
					onClose={() => setSelectedWorkspaceId(null)}
				/>
			)}
		</div>
	);
}

export default WorkspacesPage;
