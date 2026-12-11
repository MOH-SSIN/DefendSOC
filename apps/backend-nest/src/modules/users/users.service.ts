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
import { WorkspacesService } from '../workspaces/workspaces.service.js';
import { WorkspaceMembersService } from '../workspace-members/workspace-members.service.js';

const directoryProfileSelect = {
    id: true,
    email: true,
    username: true,
    avatarUrl: true,
    bio: true,
} as const;

export const userPublicSelect = {
    ...directoryProfileSelect,
    isTwoFactorEnabled: true,
    createdAt: true,
    updatedAt: true,
} as const;

@Injectable()
export class UsersService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly emailService: EmailService,
        private readonly workspacesService: WorkspacesService,
        private readonly workspaceMembersService: WorkspaceMembersService,
    ) { }

    //==================================================//
    //          RECHERCHE DES UTILISATEURS              //
    //==================================================//

    async findByEmail(email: string): Promise<User | null>
    {
        return this.prisma.user.findUnique(
            {
                where: { email },
            });
    }

    async findByUsername(username: string): Promise<User | null>
    {
        return this.prisma.user.findUnique(
            {
                where: { username },
            });
    }

    async findById(id: string)
    {
        const user = await this.prisma.user.findUnique(
            {
                where: { id },
                select: userPublicSelect,
            });

        if (!user)
            throw new NotFoundException();

        return user;
    }

    async getDirectoryProfile(id: string) {
        const profile = await this.prisma.user.findUnique({
            where: { id },
            select: directoryProfileSelect,
        });
        if (!profile) throw new NotFoundException('User not found.');
        return profile;
    }
    
    async deleteAccount(userId: string)
    {
        const user = await this.prisma.user.findUnique(
            {
                where: { id: userId },
                select: { id: true },
            });

        if (!user)
            throw new NotFoundException('User not found');

        await this.workspaceMembersService.evictMembershipFromFastApi(userId);

        await this.workspacesService.removeAllOwnedByUser(userId);

        await this.prisma.user.delete({ where: { id: userId } });

        return { message: 'Account deleted successfully.' };
    }

    async findByIdForTwoFactor(userId: string)
    {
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

    async markEmailAsVerified(userId: string)
    {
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

    async validateUser(email: string, pass: string)
    {
        const user = await this.findByEmail(email);
        if (!user || !user.passwordHash)
        {
            throw new UnauthorizedException('Invalid email or password.');
        }

        const isPasswordValid = await bcrypt.compare(pass, user.passwordHash);
        if (!isPasswordValid)
        {
            throw new UnauthorizedException('Invalid email or password.');
        }

        return user;
    }

    //==================================================//
    //         REVOKEDTOKEN AND DELETE                  //
    //==================================================//

    async isTokenRevoked(jti: string): Promise<boolean>
    {
        const revokedToken = await this.prisma.revokedToken.findUnique(
            {
                where: { jti },
            });

        return revokedToken !== null;
    }

    @Cron(CronExpression.EVERY_HOUR)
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
    async cleanUnverifiedUsers()
    {
        return this.prisma.user.deleteMany(
            {
                where:
                {
                    isEmailVerified: false,
                    createdAt:
                    {
                        lte: new Date(Date.now() - 12 * 60 * 60 * 1000),
                    },
                },
            });
    }

    //==================================================//
    //           GESTION DE L'OTP (EMAIL)               //
    //==================================================//

    async updateOtp(
        userId: string,
        otpCode: string,
        otpExpiresAt: Date,
    )
    {
        return this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    otpCode,
                    otpExpiresAt,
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

    //==================================================//
    //                 FORGOT PASSWORD                  //
    //==================================================//

    async setPasswordResetCode(
        userId: string,
        codeHash: string,
        expiresAt: Date,
    )
    {
        return this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    resetPasswordCode: codeHash,
                    resetPasswordExpiresAt: expiresAt
                }
            }
        )
    }

    async clearPasswordResetCode(userId: string)
    {
        return this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    resetPasswordCode: null,
                    resetPasswordExpiresAt: null,
                }
            }
        )
    }

    async updateForgotPassword(userId: string, passwordHash: string)
    {
        return this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    passwordHash,
                    resetPasswordCode: null,
                    resetPasswordExpiresAt: null,
                },
            }
        );
    }

    //==================================================//
    //      CREATION ET SUPPRESSION Dyal COMPTES        //
    //==================================================//

    async create(
        data: SignupDto,
        otpCode: string,
        otpExpiresAt: Date,
    )
    {
        const existinEmail = await this.findByEmail(data.email);
        if (existinEmail)
            throw new ConflictException('User with this email already exists');

        const existinUsername = await this.findByUsername(data.username);
        if (existinUsername)
            throw new ConflictException('User with this username already exists');

        const saltRound = 10;
        const passwordHash = await bcrypt.hash(data.password, saltRound);

        try
        {
            return await this.prisma.user.create(
                {
                    data:
                    {
                        email: data.email,
                        username: data.username,
                        passwordHash,
                        otpCode,
                        otpExpiresAt,
                    },
                    select: userPublicSelect,
                });
        }
        catch
        {
            throw new InternalServerErrorException('Failed to create user account');
        }
    }

    //==================================================//
    //                     OAUTH                        //
    //==================================================//

    async updateLastLogin(userId: string)
    {
        return this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    lastLoginAt: new Date(),
                },
            });
    }

    private async generateUniqueUsername(source: string): Promise<string>
    {
        const localPart = source
            .split('@')[0]
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');

        let base = localPart.replace(/[^a-zA-Z0-9_-]/g, '');

        if (base.length < 3)
            base = 'user';

        base = base.slice(0, 14);

        for (let i = 0; i < 10; i++)
        {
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

    async findOrCreateFromOAuth(profile: OAuthProfile): Promise<User>
    {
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

        if (existingUser)
        {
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

        try
        {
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
        catch
        {
            throw new InternalServerErrorException('Failed to create user account');
        }
    }


    //==================================================//
    //             MISE A JOUR DU PROFIL                //
    //==================================================//

    async updateProfile(
        userId: string,
        data: UpdateProfileDto,
        file?: Express.Multer.File)
    {
        //bloque User si fait une username deja exist
        if (data.username)
        {
            const existingUser = await this.findByUsername(data.username);

            if (existingUser && existingUser.id !== userId)
                throw new ConflictException('Username is already taken');
        }

        // Preparer les Donne qui on a enregistrer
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

        try
        {
            return await this.prisma.user.update(
                {
                    where: { id: userId },
                    data: updateData,
                    select: userPublicSelect,
                });
        }
        catch
        {
            throw new InternalServerErrorException('Failed to update user profile');
        }
    }

    //==================================================//
    //          CHANGEMENT DU MOT DE PASSE              //
    //==================================================//

    async updatePassword(userId: string, data: ChangePasswordDto)
    {
        const user = await this.prisma.user.findUnique(
            {
                where: { id: userId },
                select: { id: true, passwordHash: true },
            });

        if (!user)
            throw new NotFoundException('User not found');

        if (!user.passwordHash)
            throw new BadRequestException('This account has no password');

        const isPasswordValid = await bcrypt.compare(data.oldPassword, user.passwordHash);
        if (!isPasswordValid)
            throw new BadRequestException('Invalid old password');

        if (data.newPassword === data.oldPassword)
            throw new BadRequestException('New password must be different from the old one.');

        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(data.newPassword, saltRounds);

        try
        {
            await this.prisma.user.update(
                {
                    where: { id: userId },
                    data:
                    {
                        passwordHash,
                        lastPasswordUpdate: new Date(),
                    },
                });
            return { message: 'Password updated successfully' };
        }
        catch
        {
            throw new InternalServerErrorException('Failed to update password');
        }
    }

    //==================================================//
    //              CHANGEMENT DE L'EMAIL               //
    //==================================================//

    async updateEmail(userId: string, dto: ChangeEmailDto)
    {
        const user = await this.prisma.user.findUnique(
            {
                where: { id: userId },
                select: { id: true, passwordHash: true },
            });

        if (!user)
            throw new NotFoundException('User not found');

        if (!user.passwordHash)
            throw new BadRequestException('This account has no password, so its email cannot be changed here');

        const isPasswordValid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
        if (!isPasswordValid)
            throw new BadRequestException('Invalid current password');

        const existingEmail = await this.findByEmail(dto.newEmail);
        if (existingEmail && existingEmail.id !== userId)
            throw new ConflictException('Email is already taken');

        //OTP and Hash code and Expiration de 2min
        const otpCode = randomInt(0, 1_000_000).toString().padStart(6, '0');

        const optHash = await bcrypt.hash(otpCode, 10);

        const nowDate = new Date();
        const otpExpiresAt = new Date(nowDate.getTime() + 2 * 60 * 1000);

        await this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    pendingEmail: dto.newEmail,
                    otpCode: optHash,
                    otpExpiresAt,
                }
            }
        )

        try
        {
            await this.emailService.sendCodeEmail(
                dto.newEmail,
                'Verify your new email address',
                'You asked to change the email address of your DefendSOC account. Use the code below to confirm this new address.',
                otpCode,
                2,
            )
        }
        catch
        {
            await this.clearOtp(userId);

            throw new HttpException('Unable to send the verification email. Please try again.',
                HttpStatus.SERVICE_UNAVAILABLE);
        }

        return { message: 'Verification code sent to your new email address.' };
    }

    async verifyEmailChange(
        userId: string,
        dto: VerifyEmailChangeDto,
    )
    {
        const user = await this.prisma.user.findUnique(
            {
                where: { id: userId },
                select:
                {
                    id: true,
                    pendingEmail: true,
                    otpCode: true,
                    otpExpiresAt: true,
                },
            }
        );

        if (
            !user ||
            !user.pendingEmail ||
            !user.otpCode ||
            !user.otpExpiresAt
        )
        {
            throw new BadRequestException('No pending email change found');
        }

        if (user.pendingEmail !== dto.newEmail)
            throw new BadRequestException('Email address does not match the pending change');
            
        const nowDate = new Date();
        if (user.otpExpiresAt <= nowDate)
        {
            await this.prisma.user.update(
                {
                    where: { id: userId },
                    data: 
                    { 
                        pendingEmail: null,
                        otpCode: null,
                        otpExpiresAt: null
                    },
            });
            throw new BadRequestException('Verification code has expired');
        }

        const isCodeValid = await bcrypt.compare(dto.otpCode, user.otpCode);
        if (!isCodeValid)
            throw new BadRequestException('Invalid verification code');

        const existingEmail = await this.findByEmail(user.pendingEmail);

        if (existingEmail && existingEmail.id !== userId)
            throw new ConflictException('Email is already taken.');

        await this.prisma.user.update(
            {
                where: { id: userId },
                data:
                {
                    email: user.pendingEmail,
                    pendingEmail: null,
                    otpCode: null,
                    otpExpiresAt: null,
                }
            }
        );

        return { message: 'Email address changed successfully.' };
    }

    //  search for a user
    async searchUsers(searchQuery: string, excludedUserIds: string[] = []) {
        const cleanQuery = searchQuery?.trim(); // Guard
        if (!cleanQuery  || cleanQuery.length < 2) {
            return [];
        }

        const escapedQuery = cleanQuery.replace(/[\\%_]/g, '\\$&');

        return await this.prisma.user.findMany({
            where: {
                AND: [
                    {
                        OR: [
                            {
                                username: {
                                    contains: escapedQuery,
                                    mode: 'insensitive',
                                },
                            },
                            {
                                email: {
                                    contains: escapedQuery,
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
            select: directoryProfileSelect,
            take: 10, // to prevent massive payloads (10 is a reasonable limit for a dropdown search)
            orderBy: {
                username: 'asc', // the results are sorted alphabetically ascending by username
            },
        });
    }
}
