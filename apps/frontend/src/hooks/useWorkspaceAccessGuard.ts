import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { showToast } from '@/components/ui/toast';
import { setWorkspaceAccessRevokedHandler } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useWorkspace } from '@/hooks/useWorkspace';

export function useWorkspaceAccessGuard() {
    const navigate = useNavigate();
    const { user } = useAuth();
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

        const onMembershipChange = (event: Event) => {
            const update = (event as CustomEvent<{
                workspaceId: string;
                targetUserId: string;
                action: string;
                member?: { status?: string };
            }>).detail;
            if (update?.workspaceId !== workspaceId || update.targetUserId !== user?.id) return;
            if (update.action === 'removed' || update.member?.status === 'DISABLED') leave();
        };
        window.addEventListener('defendsoc:workspace-members-updated', onMembershipChange);

        return () => {
            window.removeEventListener('defendsoc:workspace-members-updated', onMembershipChange);
            setWorkspaceAccessRevokedHandler(null);
        };
    }, [workspaceId, user?.id, navigate]);
}
