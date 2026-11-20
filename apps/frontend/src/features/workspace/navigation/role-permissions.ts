import type { WorkspaceRole } from "@/features/global/workspaces/types/workspace.types";
import type { WorkspaceNavigationPath } from "./workspace-navigation";

export const rolePermissions: Record<
  WorkspaceRole,
  readonly WorkspaceNavigationPath[]
> = {
  OWNER: ["dashboard", "members", "invitations"],

  SOC_ADMIN: [
    "dashboard",
    "logs",
    "alerts",
    "soc-chat",
    "members",
    "invitations",
  ],

  ANALYST: ["dashboard", "logs", "alerts", "soc-chat"],
};
