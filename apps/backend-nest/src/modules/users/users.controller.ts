import {
    Controller,
    UseGuards,
    Get,
    Param,
    ParseUUIDPipe,
    Query,
    Body,
    Patch,

    UseInterceptors,
    UploadedFile,
} from '@nestjs/common';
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

    //kan verifier password actuel, enregistre pendingEmail et envoie OTP code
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

    //kan verifier OTP code et confirme le changement d'email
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
        if (!query || query.trim() === '') {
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
