import { useEffect, useState } from "react";

import { getWorkspaces } from "../services/workspace.service";
import type { Workspace } from "../types/workspace.types";

function WorkspacesPage() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchWorkspaces() {
      try {
        setLoading(true);
        setError(null);

        const data = await getWorkspaces();

        setWorkspaces(data.workspaces);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Something went wrong"
        );
      } finally {
        setLoading(false);
      }
    }

    fetchWorkspaces();
  }, []);

  if (loading) {
    return <p>Loading workspaces...</p>;
  }

  if (error) {
    return <p>Error: {error}</p>;
  }

  if (workspaces.length === 0) {
    return <p>You don't have any workspaces yet.</p>;
  }

  return (
    <div>
      <h1>My Workspaces</h1>

      {workspaces.map((workspace) => (
        <div key={workspace.id}>
          <h2>{workspace.name}</h2>
          <p>{workspace.description || "No description"}</p>
          <p>Your role: {workspace.members[0]?.role}</p>
        </div>
      ))}
    </div>
  );
}

export default WorkspacesPage;
