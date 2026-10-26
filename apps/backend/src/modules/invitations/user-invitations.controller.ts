import { Controller, Get, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { MockAuthGuard } from '../../common/guards/mock-auth.guard.js';
import { InvitationsService } from './invitations.service.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';

@Controller('/users/me/invitations')
@UseGuards(MockAuthGuard)
export class UserInvitationsController {
    constructor (private readonly invitationService: InvitationsService) {}

    @Get()
    @HttpCode(HttpStatus.OK)
    async getMyInvitations(@CurrentUser('userId') userId:string) {
        return this.invitationService.getMyPendingInvitations(userId);
    }
}
