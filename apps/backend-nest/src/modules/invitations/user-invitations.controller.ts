import { Controller, Get, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { InvitationsService } from './invitations.service.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { ThrottlerGuard } from '@nestjs/throttler';

@Controller('/users/me/invitations')
@UseGuards(JwtAuthGuard, ThrottlerGuard)
export class UserInvitationsController {
    constructor (private readonly invitationService: InvitationsService) {}

    @Get()
    @HttpCode(HttpStatus.OK)
    async getMyInvitations(@CurrentUser('userId') userId:string) {
        return this.invitationService.getMyPendingInvitations(userId);
    }
}
