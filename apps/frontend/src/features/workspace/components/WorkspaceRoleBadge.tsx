import Badge, { type BadgeTone } from '@/components/ui/Badge';
import type { WorkspaceRole } from '@/features/global/workspaces/types/workspace.types';
import { getWorkspaceRoleLabel } from '@/features/global/workspaces/utils/workspace-role-label';

const roleTones: Record<WorkspaceRole, BadgeTone> = {
  OWNER: 'owner',
  SOC_ADMIN: 'admin',
  ANALYST: 'analyst',
};

export default function WorkspaceRoleBadge({
  role,
  className,
}: {
  role: WorkspaceRole;
  className?: string;
}) {
  return <Badge tone={roleTones[role]} className={className}>{getWorkspaceRoleLabel(role)}</Badge>;
}
