import { useEffect, useState } from "react";

import { useWorkspace } from "@/hooks/useWorkspace";
import { getWorkspaceMembers } from "../services/members.service";
import type { WorkspaceMember } from "../types/members.types";

function MembersPage() {
const workspace = useWorkspace();

const [members, setMembers] = useState<WorkspaceMember[]>([]);
const [loading, setLoading] = useState(true);
const [error, setError] = useState("");

useEffect(() => {
	async function fetchMembers() {
		try {
			setLoading(true);
			setError("");

			const response = await getWorkspaceMembers(workspace.id);

			setMembers(response.members);
		} catch (error) {
			setError(
				error instanceof Error
					? error.message
					: "Failed to fetch workspace members."
		);
		} finally {
			setLoading(false);
		}
	}

	fetchMembers();
}, [workspace.id]);

if (loading) {
		return <p>Loading members...</p>;
}

if (error) {
		return <p>Error: {error}</p>;
}

return (
	<div>
		<h1>Workspace Members</h1>

		<p>Total members: {members.length}</p>
		<br />

		{members.map((member) => (
			<div key={member.id}>
				<p>Username: {member.user.username}</p>
				<p>Email: {member.user.email}</p>
				<p>Role: {member.role}</p>
				<p>Status: {member.status}</p>
				<hr />
			</div>
		))}
	</div>
);
}

export default MembersPage;