import {
    Injectable,
    UnauthorizedException,
    BadRequestException,
    HttpException,
    HttpStatus,
    NotFoundException
} from '@nestjs/common';
import { LoginDto } from "./dto/login.dto.js";
import { SignupDto } from "./dto/signup.dto.js";
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service.js';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { EmailService } from '../email/email.service.js';
import * as bcrypt from 'bcrypt';
import { VerifyEmailDto } from './dto/verify-email.dto.js';
import { ResendOtpDto } from './dto/resend-otp.dto.js';
import { randomInt } from 'node:crypto';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js'
import { ResetPasswordDto } from './dto/reset-password.dto.js'
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';
import { TwoFactorService } from './two-factor.service.js';
import { DisableTwoFactorDto } from './dto/disable-2fa.dto.js'
import { OAuthProfile } from '../../common/interfaces/oauth-profile.interface.js';
import { encryptSecret, decryptSecret } from '../../common/utils/secret-crypto.js';


@Injectable()
export class AuthService
{
    constructor(
        private readonly usersService: UsersService ,
        private readonly jwtService: JwtService,
        private readonly emailService: EmailService,
        private readonly prisma: PrismaService,
        private readonly twoFactorService: TwoFactorService
    ) {}

    // signyp method
    async signup(dto: SignupDto)
    {
        //hana ghadi Ngenerer un code OTP a 6 chiffres 
        const otpCode = randomInt(0, 1_000_000).toString().padStart(6, '0');

        //l'expiration a 2 minutes
        const nowDate = new Date();
        const otpExpiresAt = new Date(nowDate.getTime() + 2 * 60 * 1000);

        const otpHash = await bcrypt.hash(otpCode, 10);

        const user = await this.usersService.create(
            dto,         // data
            otpHash,     // otpCode
            otpExpiresAt,// otpExpiresAt
            nowDate,     // represente otpLastSentAt
        );

        //Envoyer OTP par e-mail
        try
        {
            await this.emailService.sendEmail(
                user.email,//to
                'Verify your email address',//subject
                `Your verification code is ${otpCode} It expires in 2 minutes.`,//text
            )
        }
        catch
        {
            console.error('Failed to send signup verification email:');

            await this.usersService.clearOtp(user.id);

            throw new HttpException('Unable to send the verification email. Please try again.',
                HttpStatus.SERVICE_UNAVAILABLE);
        }

        return {
            message: 'Account created. Please check your email to verify your account.',
        };
    }


    private async generateAccessToken(user: {
        id: string;
        email: string;
        username: string;
    })
    {
        const payload: JwtPayload = {
            sub: user.id,
            email: user.email,
            username: user.username,
            jti: randomUUID(),
        };

        const accessToken = await this.jwtService.signAsync(payload);

        return {
            message: 'Login successful.',
            accessToken,
            user:
            {
                id: user.id,
                email: user.email,
                username: user.username,
            },
        };
    }

    // login method
    async login(dto: LoginDto)
    {
        const user = await this.usersService.validateUser(dto.email, dto.password);

        if (!user.isEmailVerified)
            throw new UnauthorizedException(
                {
                    code: 'EMAIL_NOT_VERIFIED',
                    message: 'Please verify your email before logging in.',
                }
            );

        // Si la 2FA est activée, créer un tempToken
        if (user.isTwoFactorEnabled)
        {
            const tempToken = await this.jwtService.signAsync(
                { sub: user.id, purpose: '2fa'},
                { expiresIn: '5m' });

            return {
                message: 'Two-factor code required.',
                requiresTwoFactor: true,
                tempToken,
            };
        }
        // Si la 2FA est desactive, genere le JWT final
        return this.generateAccessToken(user);
    }

    async loginWithOAuth(profile: OAuthProfile)
    {        
        const user = await this.usersService.findOrCreateFromOAuth(profile);

        if (user.isTwoFactorEnabled)
        {
            const tempToken = await this.jwtService.signAsync(
                { sub: user.id, purpose: '2fa' },
                { expiresIn: '5m' },
            );

            return {
                message: 'Two-factor code required.',
                requiresTwoFactor: true,
                tempToken,
            };
        }

        return this.generateAccessToken(user);
    }

    async loginWithTwoFactorToken(tempToken: string, code: string)
    {
        let payload: {
            sub?: string;
            purpose?: string
        };

        try
        {
            payload = await this.jwtService.verifyAsync(tempToken);
        }
        catch
        {
            throw new UnauthorizedException('Invalid or expired session.');
        }

        if (payload.purpose !== '2fa' || !payload.sub)
            throw new UnauthorizedException('Invalid or expired session.');

        // retrouver User
        const user = await this.prisma.user.findUnique({
            where: { id: payload.sub },
        });

        if (!user || !user.isTwoFactorEnabled)
            throw new UnauthorizedException('Invalid or expired session.');

        const isValid = await this.verifySecondFactor(
            user.id,
            user.twoFactorSecret,
            code
        );

        if (!isValid)
            throw new UnauthorizedException('Invalid authentication code.');

        return this.generateAccessToken(user);
    }

    // verifyEmail methode
    async verifyEmail(dto :VerifyEmailDto)
    {
        const user = await this.usersService.findByEmail(dto.email);

        if (!user || user.isEmailVerified)
        {
            throw new BadRequestException('Invalid verification request.');
        }

        if (!user.otpCode || !user.otpExpiresAt || user.otpExpiresAt.getTime() <= Date.now())
        {
            throw new BadRequestException('Invalid or expired verification code');
        }

        if (user.otpBlockedUntil)
        {
            throw new HttpException( 'Too many attempts. Please request a new code.',
                HttpStatus.TOO_MANY_REQUESTS);
        }

        const isCodeValid = await bcrypt.compare(dto.code, user.otpCode);

        if (!isCodeValid)
        {
            const attempts = user.otpFailedAttempts + 1;

            await this.usersService.updateOtpAttempts(
                user.id,
                attempts,
                attempts >= 5 ? user.otpExpiresAt : null,
            );

            throw new BadRequestException('Invalid or expired verification code');
        }

        await this.usersService.markEmailAsVerified(user.id);

        return {
            message : 'Email verified successfully, You can now log in.',
        }
    }

    // resendOtp methode
    async resendOtp(dto :ResendOtpDto)
    {
        const user = await this.usersService.findByEmail(dto.email);

        //voila hna mkn7dadtch wach compte exist ou deja verifie
        if (!user || user.isEmailVerified)
        {
            return { message: 'If the account requires verification, a new code will be sent when permitted.' };

        }

        //avant man dir lih cooldown , ndire une verification bali rah <=2 (tentative)
        if (user.otpResendCount >= 2)
        {
            await this.usersService.deleteUnverifiedUser(user.id);

            throw new BadRequestException('Maximum OTP resend limit reached. Please sign up again.');
        }

        //cooldown dyal 60s
        const nowDate = new Date();
        const waitingTimeMs = 60 * 1000;

        if(user.otpLastSentAt && nowDate.getTime() - user.otpLastSentAt.getTime() < waitingTimeMs)
        {
            throw new HttpException( 'Please wait before requesting another verification code.', HttpStatus.TOO_MANY_REQUESTS);
        }

        const otpCode = randomInt(0, 1_000_000).toString().padStart(6, '0');

        const optHash = await bcrypt.hash(otpCode, 10);

        const otpExpiresAt = new Date(nowDate.getTime() + 2 * 60 * 1000);

        //Enregistrer new OTP 9bale envoi

        await this.usersService.updateOtp( //nsit await
            user.id,
            optHash,
            otpExpiresAt,
            nowDate
        )
        try
        {
            await this.emailService.sendEmail(
                user.email,
                'Your new email verification code',
                `Your verification code is ${otpCode} It expires in 2 minutes.`,
            )

            //voila apres envoi de message kan incrementOptRequest
            await this.usersService.incrementOtpResendCount(user.id);
        }
        catch
        {
            console.error('Failed to send resendOtp verification email:');

            await this.usersService.clearOtp(user.id);

            throw new HttpException( 'Unable to send the verification email. Please try again.',
                HttpStatus.SERVICE_UNAVAILABLE );
        }
        return { message: 'If the account requires verification, a new code has been sent.' };
    }

    // forgotPassword methode
    async forgotPassword(dto : ForgotPasswordDto)
    {
        const user = await this.usersService.findByEmail(dto.email);

        const message = 'If an eligible account exists, a password reset code will be sent';

        if (!user || !user.isEmailVerified)
        {
            return { message };
        }

        //
        const   nowDate = new Date();
        const   windowDurationMs = 1 * 60 * 60 * 1000;

        let     requestCount = user.resetPasswordRequestCount;
        const   windowStartedAt = user.resetPasswordRequestWindowStartedAt;

        if (!windowStartedAt ||
            nowDate.getTime() - windowStartedAt.getTime() >= windowDurationMs
        )
            requestCount = 0;
        
        //hde chek 5ase ikon apres madarte requestCount a zero (nouvel periode)
        if (requestCount >= 3)
        {
            throw new HttpException('Too many password reset requests. Please try again later.',
                HttpStatus.TOO_MANY_REQUESTS);
        }

        const requestWindowStartedAt = 
            windowStartedAt &&
            nowDate.getTime() - windowStartedAt.getTime() < windowDurationMs
                ? windowStartedAt
                : nowDate;

        // cooldown dyal 60s
        const lasSentAt = user.resetPasswordLastSentAt;
        const waitingTimeMs = 60 * 1000;

        if (lasSentAt && nowDate.getTime() - lasSentAt.getTime() < waitingTimeMs)
        {
            throw new HttpException('Please wait before requesting another verification code.', HttpStatus.TOO_MANY_REQUESTS);
        }

        const resetCode = randomInt(0, 1_000_000).toString().padStart(6, '0');

        const codeHash = await bcrypt.hash(resetCode, 10);
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

        await this.usersService.setPasswordResetCode(
            user.id,
            codeHash,
            expiresAt,
            nowDate,
        );
        
        try
        {
            await this.emailService.sendEmail(
                user.email,
                'Reset your password',
                `Your password reset code is ${resetCode}. It expires in 10 minutes.`,
            );

            await this.usersService.updatePasswordResetRequestLimit(
                user.id,
                requestCount + 1,
                requestWindowStartedAt,
            )
        }
        catch(error)
        {
            console.error('Failed to send password reset email:', error);

            await this.usersService.clearPasswordResetCode(user.id);

            throw new HttpException('Unable to send the password reset email. Please try again.,',
                HttpStatus.SERVICE_UNAVAILABLE);
        }

        return { message };
    }

    async resetPassword(dto : ResetPasswordDto)
    {
        const user = await this.usersService.findByEmail(dto.email);

        if (!user || !user.isEmailVerified)
        {
           throw new BadRequestException('Invalid or expired password reset code.'); 
        }

        //verifier wach code existe
        if (!user.resetPasswordCode || !user.resetPasswordExpiresAt)
        {
            throw new BadRequestException('Password reset code has expired.');
        }

        //Verifier l’expiration dyale code resu
        if (user.resetPasswordExpiresAt.getTime() <= Date.now())
        {
            await this.usersService.clearPasswordResetCode(user.id);

            throw new BadRequestException('Invalid or expired password reset code.');
        }

        //limiter tentative 
        if (user.resetPasswordAttempts >= 5)
        {
            throw new BadRequestException('Too many incorrect attempts. Request a new reset code.');
        }

        //kan compari code avec Hash
        const isCodeValide = await bcrypt.compare(dto.code, user.resetPasswordCode);

        if (!isCodeValide)
        {
            await this.usersService.incrementPasswordResetAttempts(user.id);

            throw new BadRequestException('Invalid or expired password reset code.');
        }

        //Enregistrer new password
        const passwordHash = await bcrypt.hash(dto.newPassword, 10);

        await this.usersService.updateForgotPassword(user.id, passwordHash);

        return { message: 'Password reset successfully.'}
    }

    // logout method
    async logout (userId: string, jti: string, exp: number)
    {
        await this.prisma.revokedToken.create(
        {
            data:
            {
                userId,
                jti,
                expiresAt: new Date(exp * 1000),
            },
        });

        return {message: 'Logout successful.'};
    }

    //Fabriquer 8 codes de secours, chacun de 6 chiffres
    private generateBackupCodes(): string[]
    {
        const codes: string[] = [];

        for (let i = 0; i < 8; i++)
        {
            const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
            codes.push(code);
        }

        return codes;
    }

    //enregistrer les codes (hashes) en DB
    private async saveBackupCodes(userId: string, codes: string[])
    {
        await this.prisma.twoFactorBackupCode.deleteMany(
        {
            where : { userId },
        });

        for (const code of codes)
        {
            const codeHash = await bcrypt.hash(code, 10);

            await this.prisma.twoFactorBackupCode.create(
                {
                    data: { userId, codeHash },
                }
            );
        }
    }

    private async consumeBackupCode(userId: string, code: string): Promise<boolean>
    {
        //kan recupere tous backup codes dyal user
        const backupCodes = await this.prisma.twoFactorBackupCode.findMany(
            {
                where : { userId },
            }
        );

        //ckan compare code recu ok
        for (const backupCode of backupCodes)
        {
            const isMatch = await bcrypt.compare(code, backupCode.codeHash);

            if (isMatch)
            {
                const result = await this.prisma.twoFactorBackupCode.deleteMany(
                    {
                        where: { id: backupCode.id },
                    }
                );

                return result.count === 1;
            }
        }

        return false;
    }

    private async verifySecondFactor(
        userId: string,
        secret: string | null,
        code: string,
    ): Promise<boolean>
    {
        if (!secret)
            return this.consumeBackupCode(userId, code);

        if (await this.twoFactorService.verifyCode(decryptSecret(secret), code))
            return true;

        return this.consumeBackupCode(userId, code);
    }

    async regenerateBackupCodes(userId: string, code: string)
    {
        const user = await this.usersService.findByIdForTwoFactor(userId);

        if (!user || !user.isTwoFactorEnabled)
            throw new BadRequestException('Two-factor authentication is not enabled.');

        // const isValid = await this.verifySecondFactor(user, code);
        const isValid = await this.verifySecondFactor(user.id, user.twoFactorSecret, code);

        if (!isValid)
            throw new BadRequestException('Invalid authentication code.');

        const backupCodes = this.generateBackupCodes();
        await this.saveBackupCodes(userId, backupCodes);

        return {
            message: 'New backup codes generated.',
            backupCodes
        };
    }

    async enableTwoFactor(userId : string)
    {
        const user = await this.usersService.findById(userId);

        if (!user)
            throw new NotFoundException('User not found.');

        if (user.isTwoFactorEnabled)
            throw new BadRequestException('Two-factor authentication is already enabled.');

        const secret = this.twoFactorService.generateTempSecret();

        const otpauthUrl = this.twoFactorService.generateOtpAuthUrl(
            user.email,
            secret,
        );

        const qrCode = await this.twoFactorService.generateQrCode(otpauthUrl);

        await this.prisma.user.update(
        {
            where: { id: userId },
            data:
            {
                twoFactorTempSecret: encryptSecret(secret),
            },
        });

        return { message: 'Scan the QR code with your authenticator app.', qrCode };

    }

    async verifyTwoFactorSetup(userId: string, code: string)
    {
        const user = await this.usersService.findByIdForTwoFactor(userId);

        if (!user) 
            throw new NotFoundException('User not found.');

        if (user.isTwoFactorEnabled)
            throw new BadRequestException('Two-factor authentication is already enabled.');

        if (!user.twoFactorTempSecret)
            throw new BadRequestException('Two-factor setup has not been started.');

        const isValid = await this.twoFactorService.verifyCode(
            decryptSecret(user.twoFactorTempSecret),
            code,
        );

        if (!isValid)
            throw new BadRequestException('Invalid authentication code.');

          await this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    twoFactorSecret: user.twoFactorTempSecret,
                    twoFactorTempSecret: null,
                    isTwoFactorEnabled: true,
                },
        });

        const backupCodes = this.generateBackupCodes();
        await this.saveBackupCodes(userId, backupCodes);

        return {
            message: 'Two-factor authentication enabled successfully.',
            backupCodes,   //UNE SEULE FOIS f frontend
        };
    }

    async disableTwoFactor(userId: string, dto: DisableTwoFactorDto)
    {
        const user = await this.prisma.user.findUnique(
            {
                where: { id: userId },
                select:
                {
                    id: true,
                    passwordHash: true,
                    isTwoFactorEnabled: true,
                    twoFactorSecret: true,
                },
            });
        if (!user)
            throw new NotFoundException('User not found');

        if (!user.isTwoFactorEnabled || !user.twoFactorSecret)
            throw new BadRequestException('Two-factor authentication is not enabled');

        if (user.passwordHash)
        {
            if (!dto.password)
                throw new BadRequestException('Password is required');

            const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
            
            if (!isPasswordValid)
                throw new UnauthorizedException('Invalid password');
        }

        // const isCodeValid = await this.twoFactorService.verifyCode(user.twoFactorSecret, dto.code);
        const isCodeValid = await this.verifySecondFactor(user.id, user.twoFactorSecret, dto.code);

        if (!isCodeValid)
            throw new BadRequestException('Invalid authentication code');

        await this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    isTwoFactorEnabled: false,
                    twoFactorSecret: null,
                    twoFactorTempSecret: null,
                }
            });
        
        await this.prisma.twoFactorBackupCode.deleteMany(
        {
            where: { userId },
        });

        return { message: 'Two-factor authentication disabled successfully' };    
    }
}


/*

    + cette première version ne limite pas encore le nombre total de demandes sur plusieurs heures ni les tentatives de vérification.
    Nous ajouterons ces protections ensuite.

*/
