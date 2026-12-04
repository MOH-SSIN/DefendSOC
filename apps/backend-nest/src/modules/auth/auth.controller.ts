import {
    Controller,
    Post,
    Body,
    HttpCode,
    HttpStatus,
    Request,
    UseGuards,
    Res,
    Get,
    UnauthorizedException,
} from '@nestjs/common';
import type { Response } from 'express';
import { AuthService } from './auth.service.js';
import { SignupDto } from './dto/signup.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { VerifyEmailDto } from './dto/verify-email.dto.js';
import { ResendOtpDto } from './dto/resend-otp.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js'
import { ResetPasswordDto } from './dto/reset-password.dto.js'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { GoogleAuthGuard } from '../../common/guards/google-auth.guard.js'
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { VerifyTwoFactorSetupDto } from './dto/verify-2fa.dto-setup.js'
import { DisableTwoFactorDto } from './dto/disable-2fa.dto.js';
import { VerifyLogin2faDto } from './dto/verify-login-2fa.dto.js';
import { ConfigService } from '@nestjs/config';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { byEmail } from '../../common/utils/throttle-by-email.js';
import { byUser } from '../../common/utils/throttle-by-user.js';

@Controller('auth')
export class AuthController
{
    constructor(
        private readonly authService: AuthService,
        private readonly configService: ConfigService,
    ) {}

    @Post('signup')
    @UseGuards(ThrottlerGuard)
    @Throttle({ default: { limit: 5, ttl: 60 * 60_000 } })
    @HttpCode(HttpStatus.CREATED)
    async signup(@Body() dto: SignupDto)
    {
        return await this.authService.signup(dto);
    }

    @Post('login')
    @UseGuards(ThrottlerGuard)
    @Throttle({ default: { limit: 5, ttl: 60_000, getTracker: byEmail } })
    @HttpCode(HttpStatus.OK)
    async login(
        @Body() dto: LoginDto,
        @Res({passthrough: true}) res: Response,
    )
    {
        const result = await this.authService.login(dto);

        if ('tempToken' in result)
        {
            res.cookie('two_factor_token', result.tempToken,
                {
                    httpOnly: true,
                    secure: process.env.NODE_ENV === 'production',
                    sameSite: 'lax',
                    path: '/',
                    maxAge: 5 * 60 * 1000,
                });

            res.clearCookie('access_token',//bach clear acess_token 9dime
            {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                path: '/',
            });
        }
        else
        {
            res.cookie('access_token', result.accessToken,
                {
                    httpOnly: true,
                    secure: process.env.NODE_ENV === 'production',
                    sameSite: 'lax',
                    path: '/',
                });
        }
        
        if ('tempToken' in result)
        {
            return {
                message: result.message,
                requiresTwoFactor: true,
            };
        }

        return {
            message: result.message,
            user: result.user,
        };
    }

    @Post('2fa/login')
    @UseGuards(ThrottlerGuard)
    @Throttle({ default: { limit: 5, ttl: 60_000} })
    @HttpCode(HttpStatus.OK)
    async loginWithTwoFactor(
        @Body() dto: VerifyLogin2faDto,
        @Request() req: any,
        @Res({ passthrough: true }) res: Response,
    )
    {
        const tempToken = req.cookies?.two_factor_token;

        if (!tempToken)
            throw new UnauthorizedException('Missing 2FA token');

        const result = await this.authService.loginWithTwoFactorToken(
            tempToken,
            dto.code,
        );

        res.cookie('access_token', result.accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
        });

        res.clearCookie('two_factor_token',
        {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
        });

        return {
            message: result.message,
            user: result.user,
        };
    }

    @Post('verify-email-otp')
    @UseGuards(ThrottlerGuard)
    @Throttle({ default: { limit: 5, ttl: 2 * 60_000, getTracker: byEmail } })
    @HttpCode(HttpStatus.OK)
    async verifyEmail(@Body() dto: VerifyEmailDto)
    {
        return this.authService.verifyEmail(dto);
    }

    @Post('resend-otp')
    @UseGuards(ThrottlerGuard)
    @Throttle({ default: { limit: 3, ttl: 15 * 60_000, getTracker: byEmail } })
    @HttpCode(HttpStatus.OK)
    async resendOtp(@Body() dto :ResendOtpDto)
    {
        return this.authService.resendOtp(dto)
    }

    @Post('forgot-password')
    @UseGuards(ThrottlerGuard)
    @Throttle({ default: { limit: 3, ttl: 60 * 60_000, getTracker: byEmail } })
    @HttpCode(HttpStatus.OK)
    async forgotPassword(@Body() dto : ForgotPasswordDto)
    {
        return this.authService.forgotPassword(dto);
    }

    @Post('reset-password')
    @UseGuards(ThrottlerGuard)
    @Throttle({ default: { limit: 5, ttl: 15 * 60_000, getTracker: byEmail } })
    @HttpCode(HttpStatus.OK)
    resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
    }

    @UseGuards(JwtAuthGuard)
    @Post('logout')
    async logout(
        @Request() req : any,
        @Res({ passthrough: true }) res: Response
    )
    {
        const result =  await this.authService.logout(//le cookie n’est supprimé qu’apres la revocation reussie
            req.user.userId,
            req.user.jti,
            req.user.exp,
            );
        
        res.clearCookie('access_token',
        {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
        });

        return result;
    }

    @UseGuards(JwtAuthGuard, ThrottlerGuard)
    @Throttle({ default: { limit: 3, ttl: 15 * 60_000, getTracker: byUser } })
    @Post('2fa/enable')
    async enableTwoFactor(@CurrentUser('userId') userId: string)
    {
        return this.authService.enableTwoFactor(userId);
    }

    @UseGuards(JwtAuthGuard, ThrottlerGuard)
    @Throttle({ default: { limit: 5, ttl: 5 * 60_000, getTracker: byUser } })
    @Post('2fa/verify-setup')
    async verifyTwoFactorSetup(
        @CurrentUser('userId') userId :string,
        @Body() dto: VerifyTwoFactorSetupDto
    )
    {
        return this.authService.verifyTwoFactorSetup(
            userId,
            dto.code
        )
    }

    @UseGuards(JwtAuthGuard, ThrottlerGuard)
    @Throttle({ default: { limit: 3, ttl: 15 * 60_000, getTracker: byUser } })
    @Post('2fa/backup-codes/regenerate')
    @HttpCode(HttpStatus.OK)
    async regenerateBackupCodes(
        @CurrentUser('userId') userId: string,
        @Body() dto: VerifyTwoFactorSetupDto,
    )
    {
        return this.authService.regenerateBackupCodes(userId, dto.code);
    }

    @UseGuards(JwtAuthGuard, ThrottlerGuard)
    @Throttle({ default: { limit: 5, ttl: 15 * 60_000, getTracker: byUser } })
    @Post('2fa/disable')
    @HttpCode(HttpStatus.OK)
    async disableTwoFactor(
        @CurrentUser('userId') userId: string,
        @Body() dto: DisableTwoFactorDto,
    )
    {
        return this.authService.disableTwoFactor(userId, dto);
    }

    @Get('google')
    @UseGuards(ThrottlerGuard, GoogleAuthGuard)
    @Throttle({ default: { limit: 20, ttl: 60_000 } })
    googleLogin()
    {
        // GoogleAuthGuard redirige automatiquement vers Google
    }

    @Get('google/callback')
    @UseGuards(ThrottlerGuard, GoogleAuthGuard)
    @Throttle({ default: { limit: 20, ttl: 60_000 } })
    async googleCallback(
        @Request() req: any,
        @Res() res: Response
    )
        /*
            @Request() req: Request & { user: OAuthProfile }
            import type { Request } from 'express';
        */
    {
        const frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');
        if (req.oauthError || !req.user)
            return res.redirect(`${frontendUrl}/login?error=${req.oauthError ?? 'oauth_failed'}`)

        try
        {
            const result = await this.authService.loginWithOAuth(req.user);

            if ('accessToken' in result)
            {
                res.cookie('access_token', result.accessToken,
                    {
                    httpOnly: true,
                    secure: process.env.NODE_ENV === 'production',
                    sameSite: 'lax',
                    path: '/'
                });

                return res.redirect(`${frontendUrl}/workspaces`);
            }

            res.cookie('two_factor_token', result.tempToken,
                {
                    httpOnly: true,
                    secure: process.env.NODE_ENV === 'production',
                    sameSite: 'lax',
                    path: '/',
                    maxAge: 5 * 60 * 1000,
                });

            res.clearCookie('access_token',//bach clear acess_token 9dime 
            {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                path: '/',
            });
            
            return res.redirect(`${frontendUrl}/login?twoFactorRequired=true`);
        }
        catch (error)
        {
            return res.redirect(`${frontendUrl}/login?error=oauth_failed`);
        }
    }
}

/*
    Attention : pour team dyali !!! secure: false
    convient à ton environnement HTTP local. En production avec HTTPS
    il faudra utiliser secure: true
*/