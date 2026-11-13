import {
  LayoutDashboard,
  FileText,
  TriangleAlert,
  MessageSquare,
  Users,
  Mail,
} from "lucide-react";

export const workspaceNavigation = [
  {
    label: "Dashboard",
    path: "",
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
];
