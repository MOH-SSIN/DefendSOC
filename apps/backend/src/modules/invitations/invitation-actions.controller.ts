import { Controller, HttpCode, HttpStatus, Param, Post, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { MockAuthGuard } from '../../common/guards/mock-auth.guard.js';
import { InvitationsService } from './invitations.service.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';

@Controller('invitations')
@UseGuards(MockAuthGuard)
export class InvitationActionsController {
    constructor (private readonly invitationService: InvitationsService) {}

    @Post(':id/accept')
    @HttpCode(HttpStatus.OK)
    async acceptInvitation(
        @Param('id', ParseUUIDPipe) invitationId: string,
        @CurrentUser('userId') userId: string,
    ) {
        return this.invitationService.acceptInvitation(invitationId, userId);
    }

    @Post(':id/reject')
    @HttpCode(HttpStatus.OK)
    async rejectInvitation(
        @Param('id', ParseUUIDPipe) invitationId: string,
        @CurrentUser('userId') userId: string,
    ) {
        return this.invitationService.rejectInvitation(invitationId, userId);
    }

}
