import { Module } from '@nestjs/common';
import { InvitationActionsController } from './invitation-actions.controller.js';
import { WorkspaceInvitationsController } from './workspace-invitations.controller.js';
import { UserInvitationsController } from './user-invitations.controller.js';
import { InvitationsService } from './invitations.service.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { UsersModule } from '../users/users.module.js';

@Module({
  imports: [PrismaModule, NotificationsModule, UsersModule],
  controllers: [
        WorkspaceInvitationsController,
        UserInvitationsController,
        InvitationActionsController,
    ],
  providers: [InvitationsService]
})
export class InvitationsModule {}
