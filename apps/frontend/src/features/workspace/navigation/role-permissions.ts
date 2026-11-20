import type { WorkspaceRole } from "@/features/global/workspaces/types/workspace.types";
import type { WorkspaceNavigationPath } from "./workspace-navigation";

export const rolePermissions: Record<
  WorkspaceRole,
  readonly WorkspaceNavigationPath[]
> = {
  OWNER: ["", "members", "invitations"],

  SOC_ADMIN: [
    "",
    "logs",
    "alerts",
    "soc-chat",
    "members",
    "invitations",
  ],

  ANALYST: ["", "logs", "alerts", "soc-chat"],
};
