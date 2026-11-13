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
  members: WorkspaceMembership[];
}

export interface WorkspacesResponse {
  message: string;
  count: number;
  workspaces: Workspace[];
}