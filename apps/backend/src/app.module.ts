import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from "./modules/auth/auth.module.js";
import { WorkspacesModule } from './modules/workspaces/workspaces.module.js';
import { ChatModule } from './modules/chat/chat.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '../../.env',
    }),
    PrismaModule,
    AuthModule,
    WorkspacesModule,
    ChatModule,
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}