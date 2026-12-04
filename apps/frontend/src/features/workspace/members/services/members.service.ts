import { apiFetch } from "@/lib/api";
import type {
	WorkspaceMembersResponse,
	UpdateWorkspaceMemberPayload,
	UpdateWorkspaceMemberResponse,
	RemoveWorkspaceMemberResponse,
} from "../types/members.types";

export function getWorkspaceMembers(
	workspaceId: string
): Promise<WorkspaceMembersResponse> {
	return apiFetch<WorkspaceMembersResponse>(
		`/api/v1/workspaces/${workspaceId}/members`
	);
}

export function updateWorkspaceMember(
	workspaceId: string,
	userId: string,
	data: UpdateWorkspaceMemberPayload
): Promise<UpdateWorkspaceMemberResponse> {
	return apiFetch<UpdateWorkspaceMemberResponse>(
		`/api/v1/workspaces/${workspaceId}/members/${userId}`,
		{
			method: "PATCH",
			body: JSON.stringify(data),
		}
	);
}

export function removeWorkspaceMember(
	workspaceId: string,
	userId: string
): Promise<RemoveWorkspaceMemberResponse> {
	return apiFetch<RemoveWorkspaceMemberResponse>(
		`/api/v1/workspaces/${workspaceId}/members/${userId}`,
		{
			method: "DELETE",
		}
	);
}
