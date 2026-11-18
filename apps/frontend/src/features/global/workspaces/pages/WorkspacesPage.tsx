import { useEffect, useState } from "react";

import { getWorkspaces } from "../services/workspace.service";
import type { Workspace } from "../types/workspace.types";

import WorkspaceCard from "../components/WorkspaceCard";
import AddWorkspaceCard from "../components/AddWorkspaceCard";
import CreateWorkspaceModal from "../components/CreateWorkspaceModal";

function WorkspacesPage() {
	const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [isModalOpen, setIsModalOpen] = useState(false);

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
	useEffect(() => {
		async function loadWorkspaces() {
			setLoading(true);
			await fetchWorkspaces();
			setLoading(false);
		}

		loadWorkspaces();
	}, []);

	async function handleWorkspaceCreated() {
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

			<div className="grid grid-cols-[repeat(auto-fill,minmax(290px,1fr))] gap-[22px]">
				{workspaces.map((workspace) => (
					<WorkspaceCard key={workspace.id} workspace={workspace} />
				))}
				<AddWorkspaceCard onClick={() => setIsModalOpen(true)} />
			</div>

			{isModalOpen && (
				<CreateWorkspaceModal
					onClose={() => setIsModalOpen(false)}
					onCreated={handleWorkspaceCreated}
				/>
			)}
		</div>
	);
}

export default WorkspacesPage;