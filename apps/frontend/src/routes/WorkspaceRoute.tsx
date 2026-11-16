import { useEffect, useState } from "react";
import { Navigate, Outlet, useParams } from "react-router-dom";

import { getWorkspaces } from "@/features/global/workspaces/services/workspace.service";
import type { Workspace } from "@/features/global/workspaces/types/workspace.types";

import { WorkspaceContext } from "@/contexts/WorkspaceContext";

function WorkspaceRoute() {
  const { workspaceSlug } = useParams();

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchWorkspace() {
      try {
        setLoading(true);
        setError(null);
        setWorkspace(null);

        const data = await getWorkspaces();

        const foundWorkspace = data.workspaces.find(
          (item) => item.slug === workspaceSlug
        );

        const membership = foundWorkspace?.members[0];

        if (!cancelled) {
          if (
            foundWorkspace &&
            membership?.status === "ACTIVE"
          ) {
            setWorkspace(foundWorkspace);
          }
        }
      } catch (error) {
        if (!cancelled) {
          setError(
            error instanceof Error
              ? error.message
              : "Something went wrong"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchWorkspace();

    return () => {
      cancelled = true;
    };
  }, [workspaceSlug]);

  if (loading) {
    return <p className="p-8 text-[#9aa0c3]">Loading workspace...</p>;
  }

  if (error) {
    return <p className="p-8 text-[#ff7b88]">Error: {error}</p>;
  }

  if (!workspace) {
    return <Navigate to="/workspaces" replace />;
  }

  return (
    <WorkspaceContext.Provider value={workspace}>
      <Outlet />
    </WorkspaceContext.Provider>
  );
}

export default WorkspaceRoute;
