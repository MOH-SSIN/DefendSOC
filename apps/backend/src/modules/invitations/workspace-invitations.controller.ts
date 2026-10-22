import { Body, Controller, HttpCode, HttpStatus, Param, Post, UseGuards } from '@nestjs/common';
import { MockAuthGuard } from '../../common/guards/mock-auth.guard.js';
import { WorkspaceRolesGuard } from '../../common/guards/workspace-roles.guard.js';
import { InvitationsService } from './invitations.service.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { CreateInvitationDto } from './dto/create-invitation.dto.js';

@Controller('workspaces/:workspaceId/invitations')
@UseGuards(MockAuthGuard, WorkspaceRolesGuard)
export class WorkspaceInvitationsController {
    constructor (private readonly invitationService: InvitationsService) {}

    @Post()
    @Roles('ADMIN')
    @HttpCode(HttpStatus.CREATED)
    async createInvitation (
        @Param('workspaceId') workspaceId: string,
        @Body() dto: CreateInvitationDto,
    ) {
        return this.invitationService.createInvitation(workspaceId, dto);
    }
}
