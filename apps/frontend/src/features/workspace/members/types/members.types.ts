import type {
	WorkspaceRole,
} from "@/features/global/workspaces/types/workspace.types";

import type {
	WorkspaceMemberStatus,
} from "@/features/global/workspaces/types/workspace.types";

export interface WorkspaceMemberUser {
	id: string;
	username: string;
	email: string;
	avatarUrl: string | null;
}

export interface WorkspaceMember {
	id: string;
	role: WorkspaceRole;
	status: WorkspaceMemberStatus;
	createdAt: string;
	user: WorkspaceMemberUser;
}

export interface WorkspaceMembersResponse {
	message: string;
	count: number;
	members: WorkspaceMember[];
}

export interface UpdateWorkspaceMemberPayload {
	role?: WorkspaceRole;
	status?: WorkspaceMemberStatus;
}

export interface UpdateWorkspaceMemberResponse {
	message: string;
	updatedMember: WorkspaceMember;
}

export interface RemoveWorkspaceMemberResponse {
	message: string;
}
