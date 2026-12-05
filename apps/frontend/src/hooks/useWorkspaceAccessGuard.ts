import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { showToast } from '@/components/ui/toast';
import { setWorkspaceAccessRevokedHandler } from '@/lib/api';
import { useWorkspace } from '@/hooks/useWorkspace';

export function useWorkspaceAccessGuard() {
	const navigate = useNavigate();
	const workspace = useWorkspace();
	const workspaceId = workspace?.id;

	useEffect(() => {
		if (!workspaceId) return;
		let left = false;

		const leave = () => {
			if (left) return;
			left = true;
			showToast.error('You no longer have access to this workspace.', `workspace-access-${workspaceId}`);
			void navigate('/workspaces', { replace: true });
		};

		setWorkspaceAccessRevokedHandler(leave);

		return () => {
			setWorkspaceAccessRevokedHandler(null);
		};
	}, [workspaceId, navigate]);
}
