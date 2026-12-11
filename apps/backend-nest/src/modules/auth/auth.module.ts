import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JwtStrategy } from './strategies/jwt.strategy.js';
import { GoogleStrategy } from './strategies/google.strategy.js';
import { PassportModule } from '@nestjs/passport';
import { UsersModule } from '../users/users.module.js';
import { EmailModule } from '../email/email.module.js';
import { TwoFactorService } from './two-factor.service.js';
import { WorkspaceMembersModule } from '../workspace-members/workspace-members.module.js';
import { InternalAuthController } from './internal-auth.controller.js';

@Module({
	imports: [
		UsersModule,
		EmailModule,
		PassportModule.register({defaultStrategy: 'jwt'}),
		JwtModule.registerAsync(
		{
			inject: [ConfigService],
			useFactory: (configService: ConfigService) => ({
			secret: configService.getOrThrow<string>('JWT_SECRET'), //secret: process.env.JWT_SECRET,
			signOptions: { expiresIn: '1h' },
			}),
		}
		),
		WorkspaceMembersModule
	],
	controllers: [AuthController, InternalAuthController],
	providers: [
		AuthService,
		JwtStrategy,
		TwoFactorService,
		GoogleStrategy
	],
	exports: [AuthService, JwtStrategy]
})
export class AuthModule {}

/*
	+ process.env.JWT_SECRET : recupere la variable, mais mem si ila mkanch donc (undefined)
	+ configService.getOrThrow('JWT_SECRET') : recupere la variable mais declenche une Error ila mkanch
*/

/*
	+ register() : reçoit directement un objet de configuration JWT.
	+ registerAsync() : permet de construire cet objet avec une fonction useFactory,
		qui peut recevoir des services via inject, comme ConfigService.
*/