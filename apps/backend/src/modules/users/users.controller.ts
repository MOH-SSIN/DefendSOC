import { Controller, Get, Query } from '@nestjs/common';
import { UsersService } from './users.service.js';
import {
    Controller,
    UseGuards,
    Get,
    Query,
    Body,
    Patch
} from '@nestjs/common';
import { UsersService } from './users.service.js'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import {CurrentUser} from '../../common/decorators/current-user.decorator.js'
import { SearchUsersDto } from '../users/dto/search-users.dto.js'
import { UpdateProfileDto } from '../users/dto/update-profile.dto.js'
import { ChangePasswordDto } from '../users/dto/change-password.dto.js'
import { ChangeEmailDto } from '../users/dto/change-email.dto.js'
import { VerifyEmailChangeDto } from './dto/verify-email-change.dto.js';


/*Le UsersController ne gère que les actions des utilisateurs déjà connectés (protégées par un token JWT).*/

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController{

    constructor (private readonly userServie : UsersService) {}

    @Get('me')
    async getMe(@CurrentUser('userId') userId: string)
    {
        return this.userServie.findById(userId);
    }

    @Get()
    async findAll(@Query() searchDto: SearchUsersDto) {
        return this.userServie.findAll(searchDto.search);
    }

    @Patch('profile')
    async updateProfile(
        @CurrentUser('userId') userId: string,
        @Body() dto: UpdateProfileDto,
        )
    {
        return this.userServie.updateProfile(userId, dto);
    }

    @Patch('password')
    async changePassword(
        @CurrentUser('userId') userId: string,
        @Body() dto: ChangePasswordDto,
    )
    {
        return this.userServie.updatePassword(userId, dto);
    }

    //kan verifier password actuel, enregistre pendingEmail et envoie OTP code
    @Patch('email')
    async changeEmail(
        @CurrentUser('userId') userId: string,
        @Body() dto: ChangeEmailDto,
    )
    {
        return this.userServie.updateEmail(userId, dto);
    }

    //kan verifier OTP code et confirme le changement d'email
    @Patch('email/verify')
    async verifyEmailChange(
        @CurrentUser('userId') userId: string,
        @Body() dto: VerifyEmailChangeDto,
    )
    {
        return this.userServie.verifyEmailChange(userId, dto);
    }

    @Get('search')
    async search(@Query('query') query: string) {
      console.log(`🔍 Searching for users matching: ${query}`);
      return await this.usersService.searchUsers(query);
    }
}
