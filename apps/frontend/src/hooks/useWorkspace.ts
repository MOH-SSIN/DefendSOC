import { useContext } from "react";
import { WorkspaceContext } from "@/contexts/WorkspaceContext";

export function useWorkspace() {
  const workspace = useContext(WorkspaceContext);

  if (!workspace) {
    throw new Error("useWorkspace must be used inside WorkspaceRoute");
  }

  return workspace;
}