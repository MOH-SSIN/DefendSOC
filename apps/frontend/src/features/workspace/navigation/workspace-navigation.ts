
import {
  LayoutDashboard,
  FileText,
  TriangleAlert,
  MessageSquare,
  Users,
  Mail,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

interface WorkspaceNavigationItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

export const workspaceNavigation = [
  {
    label: "Dashboard",
    path: "dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Logs",
    path: "logs",
    icon: FileText,
  },
  {
    label: "Alerts",
    path: "alerts",
    icon: TriangleAlert,
  },
  {
    label: "SOC chat",
    path: "soc-chat",
    icon: MessageSquare,
  },
  {
    label: "Members",
    path: "members",
    icon: Users,
  },
  {
    label: "Invitations",
    path: "invitations",
    icon: Mail,
  },
] satisfies WorkspaceNavigationItem[];

export type WorkspaceNavigationPath =
  (typeof workspaceNavigation)[number]["path"];
