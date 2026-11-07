import {
    Controller,
    Post,
    Body,
    HttpCode,
    HttpStatus,
    Request,
    UseGuards,
    Res,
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
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { VerifyTwoFactorSetupDto } from './dto/verify-2fa.dto-setup.js'
import { DisableTwoFactorDto } from './dto/disable-2fa.dto.js';
import { VerifyLogin2faDto } from './dto/verify-login-2fa.dto.js';

@Controller('auth')
export class AuthController
{
    constructor(private readonly authService: AuthService) {}

    //ROUTE: POST /api/v1/auth/signup
    @Post('signup')
    @HttpCode(HttpStatus.CREATED)
    async signup(@Body() dto: SignupDto)
    {
        return await this.authService.signup(dto);
    }

    //ROUTE: POST /api/v1/auth/login
    @Post('login')
    @HttpCode(HttpStatus.OK)
    async login(
        @Body() dto: LoginDto,
        @Res({passthrough: true}) res: Response,
    )
    {
        const result = await this.authService.login(dto);

        if ('accessToken' in result)
        {
            res.cookie('access_token', result.accessToken,
                    {
                        httpOnly: true,
                        secure: process.env.NODE_ENV === 'production',
                        sameSite:'lax',
                        path : '/',
                    })
        }
        return result;
    }

    @Post('2fa/login')
    async loginWithTwoFactor(
        @Body() dto: VerifyLogin2faDto,
        @Res({ passthrough: true }) res: Response,
    )
    {
        const result = await this.authService.loginWithTwoFactorToken(
            dto.tempToken,
            dto.code,
        );

        res.cookie('access_token', result.accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
        });

        return {
            message: result.message,
            user: result.user,
        };
    }

    @Post('verify-email-otp')
    @HttpCode(HttpStatus.OK)
    async verifyEmail(@Body() dto: VerifyEmailDto)
    {
        return this.authService.verifyEmail(dto);
    }

    @Post('resend-otp')
    @HttpCode(HttpStatus.OK)
    async resendOtp(@Body() dto :ResendOtpDto)
    {
        return this.authService.resendOtp(dto)
    }

    @Post('forgot-password')
    @HttpCode(HttpStatus.OK)
    async forgotPassword(@Body() dto : ForgotPasswordDto)
    {
        return this.authService.forgotPassword(dto);
    }

    @Post('reset-password')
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
        
        res.clearCookie('access_token', {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        path: '/',
        });

        return result;
    }

    @UseGuards(JwtAuthGuard)
    @Post('2fa/enable')
    async enableTwoFactor(@CurrentUser('userId') userId: string)
    {
        return this.authService.enableTwoFactor(userId);
    }

    @UseGuards(JwtAuthGuard)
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

    @UseGuards(JwtAuthGuard)
    @Post('2fa/backup-codes/regenerate')
    @HttpCode(HttpStatus.OK)
    async regenerateBackupCodes(
        @CurrentUser('userId') userId: string,
        @Body() dto: VerifyTwoFactorSetupDto,
    )
    {
        return this.authService.regenerateBackupCodes(userId, dto.code);
    }

    @UseGuards(JwtAuthGuard)
    @Post('2fa/disable')
    @HttpCode(HttpStatus.OK)
    async disableTwoFactor(
        @CurrentUser('userId') userId: string,
        @Body() dto: DisableTwoFactorDto,
    )
    {
        return this.authService.disableTwoFactor(userId, dto);
    }
}

/*
    Attention : pour team dyali !!! secure: false
    convient à ton environnement HTTP local. En production avec HTTPS
    il faudra utiliser secure: true
*/