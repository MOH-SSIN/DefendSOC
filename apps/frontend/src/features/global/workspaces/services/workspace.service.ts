import { apiFetch } from "@/lib/api";
import type { WorkspacesResponse } from "../types/workspace.types";

export function getWorkspaces(): Promise<WorkspacesResponse> {
  return apiFetch<WorkspacesResponse>("/api/v1/workspaces");
}
