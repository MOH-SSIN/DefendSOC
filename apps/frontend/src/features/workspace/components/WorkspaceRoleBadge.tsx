import Badge, { type BadgeTone } from '@/components/ui/Badge';
import type { WorkspaceRole } from '@/features/global/workspaces/types/workspace.types';

const roles: Record<WorkspaceRole, { label: string; tone: BadgeTone }> = {
  OWNER: { label: 'Owner', tone: 'owner' },
  SOC_ADMIN: { label: 'SOC Admin', tone: 'admin' },
  ANALYST: { label: 'Analyst', tone: 'analyst' },
};

export default function WorkspaceRoleBadge({
  role,
  className,
}: {
  role: WorkspaceRole;
  className?: string;
}) {
  const { label, tone } = roles[role];
  return <Badge tone={tone} className={className}>{label}</Badge>;
}
