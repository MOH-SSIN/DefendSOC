import {
    Controller,
    Post,
    Body,
    HttpCode,
    HttpStatus,
    Request,
    UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { SignupDto } from './dto/signup.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { VerifyEmailDto } from './dto/verify-email.dto.js';
import { ResendOtpDto } from './dto/resend-otp.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js'
import { ResetPasswordDto } from './dto/reset-password.dto.js'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';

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
    async login(@Body() dto: LoginDto)
    {
        return await this.authService.login(dto);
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
    logout(@Request() req : any)
    {
        return this.authService.logout(
            req.user.userId,
            req.user.jti,
            req.user.exp,
            );
    }
}
