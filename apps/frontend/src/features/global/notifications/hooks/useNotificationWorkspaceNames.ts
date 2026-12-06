import { useEffect, useState } from 'react';
import { getWorkspaces } from '@/features/global/workspaces/services/workspace.service';

export function useNotificationWorkspaceNames(): Record<string, string> {
  const [workspaceNamesById, setWorkspaceNamesById] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    void getWorkspaces()
      .then(({ workspaces }) => {
        if (cancelled) return;
        setWorkspaceNamesById(Object.fromEntries(
          workspaces.map(({ id, name }) => [id, name]),
        ));
      })
      .catch(() => {
        if (!cancelled) setWorkspaceNamesById({});
      });

    return () => { cancelled = true; };
  }, []);

  return workspaceNamesById;
}
