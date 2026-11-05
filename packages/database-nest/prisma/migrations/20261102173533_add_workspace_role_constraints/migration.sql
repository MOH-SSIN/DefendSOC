
-- Ensure that each workspace has at most one OWNER
CREATE UNIQUE INDEX one_owner_per_workspace
ON workspace_members (workspace_id)
WHERE role = 'OWNER';

-- Ensure that each workspace has at most one ACTIVE SOC_ADMIN
CREATE UNIQUE INDEX one_active_soc_admin_per_workspace
ON workspace_members (workspace_id)
WHERE role = 'SOC_ADMIN'
  AND status = 'ACTIVE';


-- Ensure that each workspace has at most one pending SOC_ADMIN invitation
CREATE UNIQUE INDEX one_pending_admin_invitation
ON invitations (workspace_id)
WHERE role = 'SOC_ADMIN'
  AND status = 'PENDING';
