import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Delete, UseGuards, ParseUUIDPipe, Query } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { WorkspaceRolesGuard } from '../../common/guards/workspace-roles.guard.js';
import { InvitationsService } from './invitations.service.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { CreateInvitationDto } from './dto/create-invitation.dto.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { CurrentMember } from '../../common/decorators/workspace-member.decorator.js'
import { WorkspaceRole } from 'database-nest';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';


@Controller('workspaces/:workspaceId/invitations')
@UseGuards(JwtAuthGuard, ThrottlerGuard, WorkspaceRolesGuard)
export class WorkspaceInvitationsController {
    constructor (private readonly invitationService: InvitationsService) {}

    @Post()
    @Throttle({ default: { limit: 10, ttl: 60_000 } })
    @Roles('OWNER', 'SOC_ADMIN')
    @HttpCode(HttpStatus.CREATED)
    async createInvitation(
        @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
        @Body() dto: CreateInvitationDto,
        @CurrentUser('userId') senderUserId: string,
        @CurrentMember('role') role: WorkspaceRole,
    ) {
        return this.invitationService.createInvitation(
            workspaceId,
            dto,
            senderUserId,
            role,
        );
    }

    @Get()
    @Roles('OWNER', 'SOC_ADMIN')
    @HttpCode(HttpStatus.OK)
    async getWorkspaceInvitation(
        @Param('workspaceId',ParseUUIDPipe) workspaceId: string,
    ) {
        return this.invitationService.getWorkspaceInvitation(workspaceId);
    }

    @Delete(':invitationId')
    @Roles('OWNER', 'SOC_ADMIN')
    @HttpCode(HttpStatus.OK)
    async cancelInvitation(
        @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
        @Param('invitationId', ParseUUIDPipe) invitationId: string,
        @CurrentMember('role') role: WorkspaceRole,
    ) {
        return this.invitationService.cancelInvitation(
            workspaceId,
            invitationId,
            role,
        );
    }

    @Get('search')
    @Throttle({ default: { limit: 30, ttl: 60_000 } })
    @Roles('OWNER', 'SOC_ADMIN')
    async searchUsers(
        @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
        @Query('search') search: string,
        @CurrentUser('userId') currentUserId: string,
    ) {
        return this.invitationService.searchUsersForInvitation(
            workspaceId,
            search,
            currentUserId,
        );
    }
}
