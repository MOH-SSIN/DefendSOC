import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from "./modules/auth/auth.module.js";
import { WorkspacesModule } from './modules/workspaces/workspaces.module.js';
import { EmailModule } from './modules/email/email.module.js'
import { UsersModule } from './modules/users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '../../.env',
    }),
    PrismaModule,
    AuthModule,
    WorkspacesModule,
    UsersModule,
    EmailModule,
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}