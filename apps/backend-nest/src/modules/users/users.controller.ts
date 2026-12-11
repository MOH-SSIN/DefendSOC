import {
    Controller,
    UseGuards,
    Get,
    Param,
    ParseUUIDPipe,
    Query,
    Body,
    Patch,
    Delete,
    Res,

    UseInterceptors,
    UploadedFile,
} from '@nestjs/common';
import type { Response } from 'express';
import { UsersService } from './users.service.js'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import {CurrentUser} from '../../common/decorators/current-user.decorator.js'
import { UpdateProfileDto } from '../users/dto/update-profile.dto.js'
import { ChangePasswordDto } from '../users/dto/change-password.dto.js'
import { ChangeEmailDto } from '../users/dto/change-email.dto.js'
import { VerifyEmailChangeDto } from './dto/verify-email-change.dto.js';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { byUser } from '../../common/utils/throttle-by-user.js';

import { AvatarUploadInterceptor } from '../../common/interceptors/avatar-upload.interceptor.js';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController
{
    constructor (private readonly userService : UsersService) {}

    @Get('me')
    async getMe(@CurrentUser('userId') userId: string)
    {
        return this.userService.findById(userId);
    }

    @Delete('me')
    @UseGuards(ThrottlerGuard)
    @Throttle({ default: { limit: 3, ttl: 60 * 60_000, getTracker: byUser } })
    async deleteMyAccount(
        @CurrentUser('userId') userId: string,
        @Res({ passthrough: true }) res: Response,
    ) {
        const result = await this.userService.deleteAccount(userId);

        const cookieOptions = {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax' as const,
            path: '/',
        };

        res.clearCookie('access_token', cookieOptions);
        res.clearCookie('two_factor_token', cookieOptions);

        return result;
    }

    @Patch('profile')
    @UseGuards(ThrottlerGuard)
    @Throttle({ default: { limit: 10, ttl: 60_000, getTracker: byUser } })
    @UseInterceptors(AvatarUploadInterceptor)
    async updateProfile(
        @CurrentUser('userId') userId: string,
        @Body() dto: UpdateProfileDto,
        @UploadedFile() file?: Express.Multer.File
    )
    {
        return this.userService.updateProfile(
            userId,
            dto,
            file);
    }

    @Patch('password')
    @UseGuards(ThrottlerGuard)
    @Throttle({ default: { limit: 5, ttl: 15 * 60_000, getTracker: byUser } })
    async changePassword(
        @CurrentUser('userId') userId: string,
        @Body() dto: ChangePasswordDto,
    )
    {
        return this.userService.updatePassword(userId, dto);
    }

    @Patch('email')
    @UseGuards(ThrottlerGuard)
    @Throttle({ default: { limit: 3, ttl: 15 * 60_000, getTracker: byUser } })
    async changeEmail(
        @CurrentUser('userId') userId: string,
        @Body() dto: ChangeEmailDto,
    )
    {
        return this.userService.updateEmail(userId, dto);
    }


    @Patch('email/verify')
    @UseGuards(ThrottlerGuard)
    @Throttle({ default: { limit: 5, ttl: 15 * 60_000, getTracker: byUser } })
    async verifyEmailChange(
        @CurrentUser('userId') userId: string,
        @Body() dto: VerifyEmailChangeDto,
    )
    {
        return this.userService.verifyEmailChange(userId, dto);
    }

    @Get('search')
    @UseGuards(ThrottlerGuard)
    @Throttle({ default: { limit: 30, ttl: 60_000 } })
    async search(
        @Query('search') query: string
    )
    {
        if (!query || query.trim() === '')
        {
            return [];
        }
        return await this.userService.searchUsers(query);
    }

    @Get(':userId/profile')
    @UseGuards(ThrottlerGuard)
    getDirectoryProfile(@Param('userId', ParseUUIDPipe) userId: string) {
        return this.userService.getDirectoryProfile(userId);
    }
}
