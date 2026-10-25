import { Controller, Get, Patch, Delete, Body, Param, HttpCode, HttpStatus, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { Req } from '@nestjs/common';
import { WorkspaceMembersService } from './workspace-members.service.js';
import { WorkspaceRolesGuard } from '../../common/guards/workspace-roles.guard.js';
import { MockAuthGuard } from '../../common/guards/mock-auth.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UpdateMemberDto } from './dto/update-member.dto.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';

@Controller('workspaces/:workspaceId/members')
@UseGuards(MockAuthGuard, WorkspaceRolesGuard)
export class WorkspaceMembersController {
    constructor (private readonly workspaceMembersService: WorkspaceMembersService) {}

    @Get()
    @Roles('ANALYST', 'ADMIN')
    @HttpCode(HttpStatus.OK)
    async findAll(
        @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
        @Req() request: any,
    ) {
        console.log('Requester role:', request.workspaceMember.role);
        return this.workspaceMembersService.findAll(
            workspaceId,
            request.workspaceMember.role,
        );
    }

    @Patch(':userId')
    @Roles('ADMIN')
    async updateMember(
        @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
        @Param('userId', ParseUUIDPipe) userId: string,
        @Body() dto: UpdateMemberDto,
        @CurrentUser('userId') currentUserId: string,
    ) {
        return this.workspaceMembersService.updateMember(
            workspaceId,
            userId,
            dto,
            currentUserId,
        );
    }

    @Delete(':userId')
    @Roles('ADMIN')
    async removeMember(
        @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
        @Param('userId', ParseUUIDPipe) userId: string,
        @CurrentUser('userId') currentUserId: string,
    ) {
        return this.workspaceMembersService.removeMember(
            workspaceId,
            userId,
            currentUserId,
        );
    }
}
