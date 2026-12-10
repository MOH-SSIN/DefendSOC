import type { WorkspaceRole } from "../types/workspace.types";

const workspaceRoleLabels: Record<WorkspaceRole, string> = {
	OWNER: "Owner",
	SOC_ADMIN: "SOC Admin",
	ANALYST: "SOC Analyst",
};

export function getWorkspaceRoleLabel(role: WorkspaceRole): string {
	return workspaceRoleLabels[role];
}
