import { apiFetch } from "@/lib/api";
import type { WorkspacesResponse, Workspace } from "../types/workspace.types";
import type { WorkspaceDetailsResponse } from "../types/workspace.types";

export interface CreateWorkspaceDto {
	name: string;
	description: string | null;
}

interface CreateWorkspaceResponse {
	message: string;
	workspace: Omit<Workspace, "members">;
}

export function getWorkspaces(): Promise<WorkspacesResponse> {
	return apiFetch<WorkspacesResponse>("/api/v1/workspaces");
}

export function createWorkspace(
	data: CreateWorkspaceDto
): Promise<CreateWorkspaceResponse> {
	return apiFetch<CreateWorkspaceResponse>("/api/v1/workspaces", {
		method: "POST",
		body: JSON.stringify(data),
		});
}

export function deleteWorkspace(
		workspaceId: string
): Promise<{ message: string; id: string }> {
		return apiFetch<{ message: string; id: string }>(
				`/api/v1/workspaces/${workspaceId}`,
				{
						method: "DELETE",
				}
		);
}

export function updateWorkspace(
	workspaceId: string,
	data: {
		name: string;
		description: string | null;
	}
): Promise<{ message: string; workspace: Workspace }> {
	return apiFetch<{ message: string; workspace: Workspace }>(
		`/api/v1/workspaces/${workspaceId}`,
		{
			method: "PATCH",
			body: JSON.stringify(data),
		}
	);
}

export function getWorkspaceDetails(
	workspaceId: string
	): Promise<WorkspaceDetailsResponse> {
	return apiFetch<WorkspaceDetailsResponse>(
		`/api/v1/workspaces/${workspaceId}`
	);
}
