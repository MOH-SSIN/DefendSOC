import { PrismaService } from '../../prisma/prisma.service.js';
import { Prisma, User } from '@prisma/client';
import { SignupDto } from '../auth/dto/signup.dto.js';
import * as bcrypt from 'bcrypt';
import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';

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
export class UsersService
{
    constructor(private readonly prisma: PrismaService) {}

    async findByEmail(email: string): Promise<User | null>
    {
        return this.prisma.user.findUnique({
        where: { email },
        });
    }

    async findByUsername(username: string): Promise<User | null>
    {
        return this.prisma.user.findUnique({
        where: { username },
        });
    }

    async findById(id: string)
    {
        return this.prisma.user.findUnique({
        where: { id },
        select: userPublicSelect,
        });
    }

    async create(data: SignupDto)
    {
        const existinEmail = await this.findByEmail(data.email);

        if (existinEmail) {
        throw new ConflictException('User with this email already exists');
        }

        const existinUsername = await this.findByUsername(data.username);

        if (existinUsername) {
        throw new ConflictException('User with this username already exists');
        }

        const saltRound = 10;
        const passwordHash = await bcrypt.hash(data.password, saltRound);

        try
        {
            return await this.prisma.user.create({
                data:
                {
                    email : data.email,
                    username: data.username,
                    passwordHash,
                },
                select: userPublicSelect,
        });
        }
        catch (error)
        {
            throw new InternalServerErrorException('Failed to create user account');
        }
    }

    async updateProfile(userId: string, data: UpdateProfileDto)
    {
        if (data.username)
        {
            const existingUser = await this.findByUsername(data.username);
            if (existingUser && existingUser.id !== userId)
                throw new ConflictException('Username is already taken');
        }
        try
        {
            return await this.prisma.user.update({
                where: { id: userId },
                data,
                select: userPublicSelect,
            });
        }
        catch (error)
        {
            throw new InternalServerErrorException('Failed to update user profile');
        }
    }

    async updatePassword(userId: string, data: ChangePasswordDto)
    {
        const user = await this.prisma.user.findUnique(
        {
            where: { id: userId },
            select: { id: true, passwordHash: true },
        });

        if (!user || !user.passwordHash) {
        throw new NotFoundException('User not found');
        }

        const isPasswordValid = await bcrypt.compare(data.oldPassword, user.passwordHash);
        if (!isPasswordValid) {
        throw new BadRequestException('Invalid old password');
        }

        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(data.newPassword, saltRounds);

        try
        {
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
        catch (error)
        {
            throw new InternalServerErrorException('Failed to update password');
        }
    }

}
