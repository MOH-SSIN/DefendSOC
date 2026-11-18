import { createContext } from "react";
import type { Workspace } from "@/features/global/workspaces/types/workspace.types";

export const WorkspaceContext = createContext<Workspace | null>(null);
