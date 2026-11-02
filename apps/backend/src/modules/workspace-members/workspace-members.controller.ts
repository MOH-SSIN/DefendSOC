import { Controller, Get, Patch, Delete, Body, Param, HttpCode, HttpStatus, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { Req } from '@nestjs/common';
import { WorkspaceMembersService } from './workspace-members.service.js';
import { WorkspaceRolesGuard } from '../../common/guards/workspace-roles.guard.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js'
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UpdateMemberDto } from './dto/update-member.dto.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';

@Controller('workspaces/:workspaceId/members')
@UseGuards(JwtAuthGuard, WorkspaceRolesGuard)
export class WorkspaceMembersController {
    constructor (private readonly workspaceMembersService: WorkspaceMembersService) {}

    @Get()
    @HttpCode(HttpStatus.OK)
    async findAll(
        @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
        @Req() request: any,
    ) {
        return this.workspaceMembersService.findAll(
            workspaceId,
            request.workspaceMember.role,
        );
    }

    @Patch(':userId')
    @Roles('OWNER', 'SOC_ADMIN')
    async updateMember(
        @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
        @Param('userId', ParseUUIDPipe) userId: string,
        @Body() dto: UpdateMemberDto,
        @CurrentUser('userId') currentUserId: string,
        @Req() request: any,
    ) {
        return this.workspaceMembersService.updateMember(
            workspaceId,
            userId,
            dto,
            currentUserId,
            request.workspaceMember.role,
        );
    }

    @Delete(':userId')
    @Roles('OWNER', 'SOC_ADMIN')
    async removeMember(
        @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
        @Param('userId', ParseUUIDPipe) userId: string,
        @CurrentUser('userId') currentUserId: string,
        @Req() request: any,
    ) {
        return this.workspaceMembersService.removeMember(
            workspaceId,
            userId,
            currentUserId,
            request.workspaceMember.role,
        );
    }
}
