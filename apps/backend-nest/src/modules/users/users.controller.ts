import {
    Controller,
    UseGuards,
    Get,
    Query,
    Body,
    Patch,

    UseInterceptors,
    UploadedFile,
} from '@nestjs/common';
import { UsersService } from './users.service.js'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import {CurrentUser} from '../../common/decorators/current-user.decorator.js'
import { SearchUsersDto } from '../users/dto/search-users.dto.js'
import { UpdateProfileDto } from '../users/dto/update-profile.dto.js'
import { ChangePasswordDto } from '../users/dto/change-password.dto.js'
import { ChangeEmailDto } from '../users/dto/change-email.dto.js'
import { VerifyEmailChangeDto } from './dto/verify-email-change.dto.js';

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

    @Get()
    async findAll(@Query() searchDto: SearchUsersDto) {
        return this.userService.findAll(searchDto.search);
    }

    @Patch('profile')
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
    async changePassword(
        @CurrentUser('userId') userId: string,
        @Body() dto: ChangePasswordDto,
    )
    {
        return this.userService.updatePassword(userId, dto);
    }

    //kan verifier password actuel, enregistre pendingEmail et envoie OTP code
    @Patch('email')
    async changeEmail(
        @CurrentUser('userId') userId: string,
        @Body() dto: ChangeEmailDto,
    )
    {
        return this.userService.updateEmail(userId, dto);
    }

    //kan verifier OTP code et confirme le changement d'email
    @Patch('email/verify')
    async verifyEmailChange(
        @CurrentUser('userId') userId: string,
        @Body() dto: VerifyEmailChangeDto,
    )
    {
        return this.userService.verifyEmailChange(userId, dto);
    }

    @Get('search')
    async search(
        @CurrentUser('userId') userId: string,
        @Query('search') query: string
    ) {
        if (!userId) {
            throw new Error('User ID is required for searching users.');
        }
        if (!query || query.trim() === '') {
            return [];
        }
    //   console.log(`🔍 Searching for users matching: ${query}`);
      return await this.userService.searchUsersByUsernameEmail(query);
    }
}
