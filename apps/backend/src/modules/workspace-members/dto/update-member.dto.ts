import { IsEnum, IsOptional } from "class-validator";
import { WorkspaceMemberStatus } from "database";

export enum UpdatedRoles {
  ANALYST = 'ANALYST',
  VIEWER = 'VIEWER',
}

export class UpdateMemberDto {
    @IsOptional()
    @IsEnum(UpdatedRoles)
    role?: UpdatedRoles

    @IsOptional()
    @IsEnum(WorkspaceMemberStatus)
    status?: WorkspaceMemberStatus
}
