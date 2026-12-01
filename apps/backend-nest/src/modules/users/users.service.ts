import { PrismaService } from '../../prisma/prisma.service.js';
import { SignupDto } from '../auth/dto/signup.dto.js';
import * as bcrypt from 'bcrypt';
import {
    ConflictException,
    Injectable,
    InternalServerErrorException,
    NotFoundException,
    BadRequestException,
    UnauthorizedException,
    HttpException,
    HttpStatus
} from '@nestjs/common';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { ChangeEmailDto } from './dto/change-email.dto.js'
import { randomInt } from 'crypto';
import { EmailService } from '../email/email.service.js';
import { OAuthProfile } from '../../common/interfaces/oauth-profile.interface.js';
import { VerifyEmailChangeDto } from './dto/verify-email-change.dto.js'
import { Cron, CronExpression } from '@nestjs/schedule';
import { User } from 'database-nest';

//les Donnees public sans exposer Password ,...
export const userPublicSelect = {
    id: true,
    email: true,
    username: true,
    avatarUrl: true,
    bio: true,
    isTwoFactorEnabled: true,
    createdAt: true,
    updatedAt: true,
} as const;

@Injectable()
export class UsersService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly emailService: EmailService,
    ) { }

    //==================================================//
    //          RECHERCHE DES UTILISATEURS              //
    //==================================================//

    async findByEmail(email: string): Promise<User | null> {
        return this.prisma.user.findUnique({
            where: { email },
        });
    }

    async findByUsername(username: string): Promise<User | null> {
        return this.prisma.user.findUnique({
            where: { username },
        });
    }

    async findById(id: string) {
        const user = await this.prisma.user.findUnique(
            {
                where: { id },
                select: userPublicSelect,
            });

        if (!user)
            throw new NotFoundException();

        return user;
    }

    async findAll(searchQuery?: string) {
        return this.prisma.user.findMany(
            {
                where: searchQuery
                    ? {
                        OR: [
                            { username: { contains: searchQuery, mode: 'insensitive' } },
                            { email: { contains: searchQuery, mode: 'insensitive' } },
                        ],
                    }
                    : undefined,
                select: userPublicSelect,
            });
    }

    async findByIdForTwoFactor(userId: string) {
        return this.prisma.user.findUnique(
            {
                where: { id: userId },
                select:
                {
                    id: true,
                    email: true,
                    isTwoFactorEnabled: true,
                    twoFactorSecret: true,
                    twoFactorTempSecret: true,
                },
            });
    }

    //==================================================//
    //           VERIFICATION Dyal L'EMAIL              //
    //==================================================//

    async markEmailAsVerified(userId: string) {
        return this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    isEmailVerified: true,
                    otpCode: null,
                    otpExpiresAt: null,
                },
                select: userPublicSelect,
            });
    }

    //==================================================//
    //                AUTHENTIFICATION                  //
    //==================================================//

    async validateUser(email: string, pass: string) {
        const user = await this.findByEmail(email);
        if (!user) {
            throw new UnauthorizedException('Invalid email or password.');
        }

        if (!user || !user.passwordHash) {
            throw new UnauthorizedException('Invalid email or password.');
        }

        const isPasswordValid = await bcrypt.compare(pass, user.passwordHash);
        if (!isPasswordValid) {
            throw new UnauthorizedException('Invalid email or password.');
        }

        return user;
    }

    //==================================================//
    //                  REVOKEDTOKEN                    //
    //==================================================//

    async isTokenRevoked(jti: string): Promise<boolean> {
        const revokedToken = await this.prisma.revokedToken.findUnique(
            {
                where: { jti },
            });

        return revokedToken !== null;
    }

    async deleteExpiredRevokedTokens()//void
    {
        await this.prisma.revokedToken.deleteMany(
            {
                where:
                {
                    expiresAt:
                    {
                        lte: new Date(),
                    },
                },
            });
    }

    @Cron(CronExpression.EVERY_HOUR)
    async cleanExpiredTokens() {
        return this.deleteExpiredRevokedTokens();
    }

    //==================================================//
    //           GESTION DE L'OTP (EMAIL)               //
    //==================================================//

    // updateopt methode [ghi bach neviter d'acceder directement a this.prisma depuis AuthService]
    async updateOtp(
        userId: string,
        otpCode: string,
        otpExpiresAt: Date,
        otpLastSentAt: Date,
    ) {
        return this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    otpCode,
                    otpExpiresAt,
                    otpLastSentAt,
                    otpFailedAttempts: 0,
                    otpBlockedUntil: null,

                }
            }
        )
    }

    async clearOtp(userId: string) {
        return this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    otpCode: null,
                    otpExpiresAt: null,
                }
            });
    }

    async updateOtpAttempts(
        userId: string,
        attempts: number,
        blockedUntil: Date | null,
    ) {
        return this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    otpFailedAttempts: attempts,
                    otpBlockedUntil: blockedUntil,
                }
            });
    }

    async incrementOtpResendCount(userId: string) {
        return this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    otpResendCount: { increment: 1 },
                },
            });
    }

    //==================================================//
    //                 FORGOT PASSWORD                  //
    //==================================================//

    async setPasswordResetCode(
        userId: string,
        codeHash: string,
        expiresAt: Date,
        sentAt: Date,
    ) {
        return this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    resetPasswordCode: codeHash,
                    resetPasswordExpiresAt: expiresAt,
                    resetPasswordAttempts: 0,
                    resetPasswordLastSentAt: sentAt
                }
            }
        )
    }

    async clearPasswordResetCode(userId: string) {
        return this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    resetPasswordCode: null,
                    resetPasswordExpiresAt: null,
                    resetPasswordAttempts: 0
                }
            }
        )
    }

    async incrementPasswordResetAttempts(userId: string) {
        return this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    resetPasswordAttempts: { increment: 1 }
                },
            }
        );
    }

    async updateForgotPassword(userId: string, passwordHash: string) {
        return this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    passwordHash,
                    resetPasswordCode: null,
                    resetPasswordExpiresAt: null,
                    resetPasswordAttempts: 0,
                },
            }
        );
    }

    async updatePasswordResetRequestLimit(
        userId: string,
        requestCount: number,
        windowStartedAt: Date,
    ) {
        return this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    resetPasswordRequestCount: requestCount,
                    resetPasswordRequestWindowStartedAt: windowStartedAt,
                }
            });
    }

    //==================================================//
    //      CREATION ET SUPPRESSION Dyal COMPTES        //
    //==================================================//

    async deleteUnverifiedUser(userId: string) {
        return this.prisma.user.deleteMany(
            {
                where:
                {
                    id: userId,
                    isEmailVerified: false,
                }
            });
    }

    async create(
        data: SignupDto,
        otpCode: string,
        otpExpiresAt: Date,
        otpLastSentAt: Date,
    ) {
        const existinEmail = await this.findByEmail(data.email);

        //Verification explicite de l'email avant d'ecrire en BDD
        if (existinEmail) {
            throw new ConflictException('User with this email already exists');
        }

        const existinUsername = await this.findByUsername(data.username);

        //Vérification explicite de username avant d'ecrire en BDD
        if (existinUsername) {
            throw new ConflictException('User with this username already exists');
        }

        //Hachage dyale Password
        const saltRound = 10;
        const passwordHash = await bcrypt.hash(data.password, saltRound);

        //voila throw exception `InternalServerErrorException` (500) pour parle que ona une problem f DB
        try {
            return await this.prisma.user.create({
                data:
                {
                    email: data.email,
                    username: data.username,
                    passwordHash,
                    otpCode,
                    otpExpiresAt,
                    otpLastSentAt,
                },
                select: userPublicSelect,
            });
        }
        catch {
            throw new InternalServerErrorException('Failed to create user account');
        }
    }

    //==================================================//
    //                     OAUTH                        //
    //==================================================//

    async updateLastLogin(userId: string) {
        return this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    lastLoginAt: new Date(),
                },
            });
    }

    private async generateUniqueUsername(source: string): Promise<string> {
        const localPart = source
            .split('@')[0]
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');

        let base = localPart.replace(/[^a-zA-Z0-9_-]/g, '');

        if (base.length < 3)
            base = 'user';

        base = base.slice(0, 14);

        for (let i = 0; i < 10; i++) {
            let candidate: string;

            if (i === 0)
                candidate = base;
            else
                candidate = `${base}${randomInt(1000, 10000)}`;

            const existing = await this.findByUsername(candidate);

            if (!existing)
                return candidate;
        }

        throw new InternalServerErrorException('Failed to generate a username');
    }

    async findOrCreateFromOAuth(profile: OAuthProfile): Promise<User> {
        if (!profile.emailVerified)
            throw new UnauthorizedException('email_not_verified');

        const email = profile.email.toLowerCase();

        const linkedUser = await this.prisma.user.findFirst(
            {
                where:
                {
                    oauthProvider: profile.provider,
                    oauthId: profile.providerId,
                },
            });

        if (linkedUser)
            return this.updateLastLogin(linkedUser.id);

        const existingUser = await this.findByEmail(email);

        if (existingUser) {
            if (!existingUser.isEmailVerified)
                throw new ConflictException('account_conflict');

            if (existingUser.oauthProvider || existingUser.oauthId)//?!
                throw new ConflictException('account_conflict');

            return this.prisma.user.update(
                {
                    where: { id: existingUser.id },
                    data:
                    {
                        oauthProvider: profile.provider,
                        oauthId: profile.providerId,
                        lastLoginAt: new Date(),
                    },
                });
        }

        const username = await this.generateUniqueUsername(profile.name || email);

        try {
            return await this.prisma.user.create(
                {
                    data:
                    {
                        email,
                        username,
                        passwordHash: null,
                        isEmailVerified: true,
                        avatarUrl: profile.avatarUrl,
                        oauthProvider: profile.provider,
                        oauthId: profile.providerId,
                        lastLoginAt: new Date(),
                    },
                });
        }
        catch {
            throw new InternalServerErrorException('Failed to create user account');
        }
    }


    //==================================================//
    //             MISE A JOUR DU PROFIL                //
    //==================================================//

    async updateProfile(
        userId: string,
        data: UpdateProfileDto,
        file?: Express.Multer.File) {
        //bloque User si fait une username deja exist
        if (data.username) {
            const existingUser = await this.findByUsername(data.username);
            // si le username deja appartinet Lhade User , pas de problem mais autre chose non
            if (existingUser && existingUser.id !== userId)
                throw new ConflictException('Username is already taken');
        }

        // Preparer les Donne li ghadi enregistre
        const updateData: {
            username?: string;
            bio?: string;
            avatarUrl?: string;
        } = {};

        if (data.username !== undefined)
            updateData.username = data.username;

        if (data.bio !== undefined)
            updateData.bio = data.bio;

        // Si un fichier est envoyé, préparer son URL
        if (file)
            updateData.avatarUrl = `/uploads/avatars/${file.filename}`;

        try {
            return await this.prisma.user.update({
                where: { id: userId },
                data: updateData,
                select: userPublicSelect,
            });
        }
        catch {
            throw new InternalServerErrorException('Failed to update user profile');
        }
    }

    //==================================================//
    //          CHANGEMENT DU MOT DE PASSE              //
    //==================================================//

    async updatePassword(userId: string, data: ChangePasswordDto) {
        //Recherche est ce que User exist plus prends lih dak chi li Mohime (id, password)
        const user = await this.prisma.user.findUnique(
            {
                where: { id: userId },
                select: { id: true, passwordHash: true },
            });

        if (!user)
            throw new NotFoundException('User not found');

        if (!user.passwordHash)
            throw new BadRequestException('This account has no password');

        //hna bach eviter crash dyal une User connecté via OAuth et essaie de changer Password
        const isPasswordValid = await bcrypt.compare(data.oldPassword, user.passwordHash);
        if (!isPasswordValid)
            throw new BadRequestException('Invalid old password');


        //kan validi lih  l'ancien Password avant d'exécuter mise a jour ok
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(data.newPassword, saltRounds);

        //voila throw exception `InternalServerErrorException` (500) pour parle que ona une problem f DB
        try {
            await this.prisma.user.update(
                {
                    where: { id: userId },
                    data:
                    {
                        passwordHash,//passwordHash : passwordHash
                        lastPasswordUpdate: new Date(),
                    },
                });
            return { message: 'Password updated successfully' };
        }
        catch {
            throw new InternalServerErrorException('Failed to update password');
        }
    }

    //==================================================//
    //              CHANGEMENT DE L'EMAIL               //
    //==================================================//

    async updateEmail(userId: string, dto: ChangeEmailDto)// voila id dyal hade user ghadi njibha b @GetCurrentUserId kal3ada
    {
        //ghadi Recuperer l'utilisateur pour avoir password hache dyalo
        const user = await this.prisma.user.findUnique(
            {
                where: { id: userId },
                select: { id: true, passwordHash: true },
            });

        if (!user)
            throw new NotFoundException('User not found');

        if (!user.passwordHash)
            throw new BadRequestException('This account has no password, so its email cannot be changed here');

        //Verifier wach password actuel correct 
        const isPasswordValid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
        if (!isPasswordValid)
            throw new BadRequestException('Invalid current password');

        //Verefier wach le nouvel e-mail est deja kayna wala la ?
        const existingEmail = await this.findByEmail(dto.newEmail);
        if (existingEmail && existingEmail.id !== userId)
            throw new ConflictException('Email is already taken');

        //OTP code
        const otpCode = randomInt(0, 1_000_000).toString().padStart(6, '0');

        //Hash OTP code
        const optHash = await bcrypt.hash(otpCode, 10);

        //Expiration de 2min
        const nowDate = new Date();
        const otpExpiresAt = new Date(nowDate.getTime() + 2 * 60 * 1000);

        //Enregistre L otp dans DB
        await this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    pendingEmail: dto.newEmail,
                    otpCode: optHash,
                    otpExpiresAt,
                    otpLastSentAt: nowDate,
                    otpFailedAttempts: 0,
                    otpBlockedUntil: null,
                    otpResendCount: 0
                }
            }
        )

        //voila throw exception `InternalServerErrorException` (500) pour parle que ona une problem f DB
        try {
            await this.emailService.sendEmail(
                dto.newEmail,
                'Verify your new email address',
                `Your verification code is ${otpCode} It expires in 2 minutes.`,
            )
        }
        catch (error) {
            console.error('Failed to send email change OTP:', error);

            await this.clearOtp(userId);

            throw new HttpException('Unable to send the verification email. Please try again.',
                HttpStatus.SERVICE_UNAVAILABLE);
        }

        return { message: 'Verification code sent to your new email address.' };

        /*
            + deux routes distinctes pour gérer le changement d'e-mail de manière sécurisé
                => 1) URL : PATCH /users/email
                    * Elle reçoit le nouvel e-mail, met à jour l'e-mail dans la base de données,
                    passe isEmailVerified à false, et envoie le code OTP par e-mail.

                => 2) POST /users/verify-email-otp
                    * utilisateur saisit le code reçu. 
                    Le backend vérifie si le code est correct et repasse isEmailVerified à true.
        */
    }

    // verifyEmailChange methode
    async verifyEmailChange(
        userId: string,            //deja connait grace JWT
        dto: VerifyEmailChangeDto,
    ) {
        const user = await this.prisma.user.findUnique(
            {
                where: { id: userId },
                select:
                {
                    id: true,
                    pendingEmail: true,
                    otpCode: true,
                    otpExpiresAt: true,
                    otpBlockedUntil: true,
                    otpFailedAttempts: true,
                },
            }
        );

        if (
            !user ||
            !user.pendingEmail ||
            !user.otpCode ||
            !user.otpExpiresAt
        ) {
            throw new BadRequestException('No pending email change found');
        }

        const nowDate = new Date();
        if (user.otpBlockedUntil && user.otpBlockedUntil > nowDate) {
            throw new BadRequestException('Too many attempts. Please try again later.');
        }


        if (user.pendingEmail !== dto.newEmail) {
            throw new BadRequestException('Email address does not match the pending change');
        }

        if (user.otpExpiresAt <= nowDate) {
            await this.clearOtp(userId);

            await this.prisma.user.update(
                {
                    where: { id: userId },
                    data:
                    {
                        pendingEmail: null,
                    }
                }
            )
            throw new BadRequestException('Verification code has expired');
        }

        const isCodeValid = await bcrypt.compare(dto.otpCode, user.otpCode);

        if (!isCodeValid) {
            const attempts = user.otpFailedAttempts + 1;
            const maxAttempts = 5;

            const blokeUntil = attempts >= maxAttempts
                ? new Date(nowDate.getTime() + 15 * 60 * 1000)
                : null;

            await this.updateOtpAttempts(
                userId,
                attempts,
                blokeUntil,
            )

            if (attempts >= maxAttempts) {
                throw new BadRequestException('Too many incorrect attempts. Try again in 15 minutes');
            }

            throw new BadRequestException(`Invalid verification code. Attempt ${attempts}/${maxAttempts}.`);
        }

        const existingEmail = await this.findByEmail(user.pendingEmail);

        if (existingEmail && existingEmail.id !== userId) {
            throw new ConflictException('Email is already taken.');
        }

        await this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    email: user.pendingEmail,
                    pendingEmail: null,
                    otpCode: null,
                    otpExpiresAt: null,
                    otpLastSentAt: null,
                    otpFailedAttempts: 0,
                    otpBlockedUntil: null,
                    otpResendCount: 0,
                }
            }
        );

        return { message: 'Email address changed successfully.' };
    }

    //  search for a user
    async searchUsers(searchQuery: string, excludedUserIds: string[] = []) {
        const cleanQuery = searchQuery?.trim(); // Guard
        if (!cleanQuery) {
            return [];
        }
        return await this.prisma.user.findMany({
            where: {
                AND: [
                    {
                        OR: [
                            {
                                username: {
                                    contains: cleanQuery,
                                    mode: 'insensitive',
                                },
                            },
                            {
                                email: {
                                    contains: cleanQuery,
                                    mode: 'insensitive',
                                },
                            },
                        ],
                    },
                    ...(excludedUserIds.length > 0
                        ? [{ id: { notIn: excludedUserIds } }]
                        : []),
                ],
            },
            select: {
                id: true,
                username: true,
                email: true,
                avatarUrl: true,
                bio: true,
                isEmailVerified: true,
            },
            take: 10, // to prevent massive payloads (10 is a reasonable limit for a dropdown search)
            orderBy: {
                username: 'asc', // the results are sorted alphabetically ascending by username
            },
        });
    }
}
