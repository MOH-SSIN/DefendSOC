export type WorkspaceRole = "OWNER" | "SOC_ADMIN" | "ANALYST";

export type WorkspaceMemberStatus = "ACTIVE" | "DISABLED";

export interface WorkspaceMembership {
	role: WorkspaceRole;
	status: WorkspaceMemberStatus;
}

export interface Workspace {
	id: string;
	name: string;
	slug: string;
	description: string | null;
	createdAt: string;
	updatedAt: string;
	members: [WorkspaceMembership];
}

export interface WorkspacesResponse {
	message: string;
	count: number;
	workspaces: Workspace[];
}

export interface WorkspaceOwner {
  username: string;
  email: string;
}

export interface WorkspaceDetails {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  members: {
    user: WorkspaceOwner;
  }[];
}

export interface WorkspaceDetailsResponse {
  message: string;
  workspace: WorkspaceDetails;
}
