import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";

import { useWorkspace } from "@/hooks/useWorkspace";
import { rolePermissions } from "@/features/workspace/navigation/role-permissions";
import type { WorkspaceNavigationPath } from "@/features/workspace/navigation/workspace-navigation";

interface RoleGuardProps {
	path: WorkspaceNavigationPath;
	children: ReactNode;
}

export default function RoleGuard({ path, children }: RoleGuardProps) {
	const workspace = useWorkspace();
	const role = workspace.members[0].role;

	const isAllowed = rolePermissions[role].includes(path);

	if (!isAllowed) {
		return (
			<Navigate
				to={`/workspaces/${encodeURIComponent(workspace.slug)}/dashboard`}
				replace
			/>
		);
	}

  return <>{children}</>;
}
