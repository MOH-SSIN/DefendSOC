import { Module } from '@nestjs/common';
import { InvitationActionsController } from './invitation-actions.controller.js';
import { WorkspaceInvitationsController } from './workspace-invitations.controller.js';
import { UserInvitationsController } from './user-invitations.controller.js';
import { InvitationsService } from './invitations.service.js';

@Module({
  controllers: [
        WorkspaceInvitationsController,
        UserInvitationsController,
        InvitationActionsController,
    ],
  providers: [InvitationsService]
})
export class InvitationsModule {}
