import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { WorkspaceMembersService } from './workspace-members.service.js';
import { WorkspaceRolesGuard } from '../../common/guards/workspace-roles.guard.js';
import { MockAuthGuard } from '../../common/guards/mock-auth.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';

@Controller('workspaces/:workspaceId/members')
@UseGuards(MockAuthGuard, WorkspaceRolesGuard)
export class WorkspaceMembersController {
    constructor (private readonly workspaceMembersService: WorkspaceMembersService) {}

    @Get()
    @Roles('ANALYST', 'ADMIN')
    @HttpCode(HttpStatus.OK)
    async findAll(
        @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    ) {
        return this.workspaceMembersService.findAll(workspaceId);
    }
}
