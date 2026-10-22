import { Controller, UseGuards } from '@nestjs/common';
import { MockAuthGuard } from '../../common/guards/mock-auth.guard.js';
import { WorkspaceRolesGuard } from '../../common/guards/workspace-roles.guard.js';
import { InvitationsService } from './invitations.service.js';

@Controller('invitations')
@UseGuards(MockAuthGuard, WorkspaceRolesGuard)
export class InvitationActionsController {
    constructor (private readonly invitationService: InvitationsService) {}
}
