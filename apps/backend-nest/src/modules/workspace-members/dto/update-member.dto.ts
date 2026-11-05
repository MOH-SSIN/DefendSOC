import { IsEnum, ValidateIf } from 'class-validator';
import { WorkspaceMemberStatus, WorkspaceRole } from 'database-nest';

export class UpdateMemberDto {
    @ValidateIf((_object, value) => value !== undefined)
    @IsEnum(WorkspaceRole, {
        message: 'Role must be OWNER, SOC_ADMIN or ANALYST.',
    })
    role?: WorkspaceRole;

    @ValidateIf((_object, value) => value !== undefined)
    @IsEnum(WorkspaceMemberStatus, {
        message: 'Status must be ACTIVE or DISABLED.',
    })
    status?: WorkspaceMemberStatus;
}