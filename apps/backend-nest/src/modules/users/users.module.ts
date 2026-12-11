import { Module } from '@nestjs/common';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { EmailModule } from '../email/email.module.js';
import { WorkspacesModule } from '../workspaces/workspaces.module.js';
import { WorkspaceMembersModule } from '../workspace-members/workspace-members.module.js';

@Module({
  imports: [EmailModule, WorkspacesModule, WorkspaceMembersModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService]
})
export class UsersModule {}
