import {
    Controller,
    UseGuards,
    Get,
    Req,
    Query,
    Search,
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

/*Le UsersController ne gère que les actions des utilisateurs déjà connectés (protégées par un token JWT).*/

@Controller('users')
export class UsersController{

    constructor (private readonly userServie : UsersService) {}

    //Recupere le profil complet dyal User
    @UseGuards(JwtAuthGuard)
    @Get('me')
    async getMe(@CurrentUser('userId') userId: string)
    {
        return this.userServie.findById(userId);
    }

    @UseGuards(JwtAuthGuard)
    @Get()
    async findAll(@Query() searchDto: SearchUsersDto) {
        return this.userServie.findAll(searchDto.search);
    }

    @UseGuards(JwtAuthGuard)
    @Patch('profile')
    async updateProfile(
        @CurrentUser('userId') userId: string,
        @Body() dto: UpdateProfileDto,
        )
    {
        return this.userServie.updateProfile(userId, dto);
    }

    @UseGuards(JwtAuthGuard)
    @Patch('password')
    async changePassword(
        @CurrentUser('userId') userId: string,
        @Body() dto: ChangePasswordDto,
    )
    {
        return this.userServie.updatePassword(userId, dto);
    }

    @UseGuards(JwtAuthGuard)
    @Patch('email')
    async changeEmail(
        @CurrentUser('userId') userId: string,
        @Body() dto: ChangeEmailDto,
    ) {
        return this.userServie.updateEmail(userId, dto);
    }
}
