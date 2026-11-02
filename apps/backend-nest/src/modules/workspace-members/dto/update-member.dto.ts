import { IsEnum, IsIn, ValidateIf } from 'class-validator';
import { WorkspaceMemberStatus, WorkspaceRole } from 'database-nest';

export class UpdateMemberDto {
    @ValidateIf((_object, value) => value !== undefined)
    @IsIn(['ANALYST', 'VIEWER'], {
        message: 'Role must be ANALYST or VIEWER.',
    })
    role?: WorkspaceRole;

    @ValidateIf((_object, value) => value !== undefined)
    @IsEnum(WorkspaceMemberStatus, {
        message: 'Status must be ACTIVE or DISABLED.',
    })
    status?: WorkspaceMemberStatus;
}