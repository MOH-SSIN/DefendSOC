import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from "./modules/auth/auth.module.js";
import { WorkspacesModule } from './modules/workspaces/workspaces.module.js';
import { ChatModule } from './modules/chat/chat.module.js';
import { EmailModule } from './modules/email/email.module.js'
import { UsersModule } from './modules/users/users.module.js';
import { WorkspaceMembersModule } from './modules/workspace-members/workspace-members.module.js';
import { InvitationsModule } from './modules/invitations/invitations.module.js';
import { ScheduleModule } from '@nestjs/schedule';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { FriendshipsModule } from './modules/friendships/friendships.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { ThrottlerModule } from '@nestjs/throttler';

@Module({
	imports: [
		EventEmitterModule.forRoot(),
		ConfigModule.forRoot({
			isGlobal: true,
			envFilePath: '../../.env',
		}),
		ThrottlerModule.forRoot({
			throttlers: [{ ttl: 60_000, limit: 100 }],
			errorMessage: 'Too many attempts. Please wait and try again.',
			getTracker: (req: Record<string, any>) => req.user?.userId ?? req.ip,
			setHeaders: false,
		}),
		ScheduleModule.forRoot(),
		PrismaModule,
		AuthModule,
		WorkspacesModule,
		ChatModule,
		FriendshipsModule,
		NotificationsModule,
		UsersModule,
		EmailModule,
		WorkspaceMembersModule,
		InvitationsModule,
	],
	controllers: [AppController],
	providers: [],
})
export class AppModule {}
