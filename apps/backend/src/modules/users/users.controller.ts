import {
    Controller,
    UseGuards,
    Get,
    Req,
    Query,
    Search,
} from '@nestjs/common';
import { UsersService } from './users.service.js'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import {CurrentUser} from '../../common/decorators/current-user.decorator.js'
import { SearchUsersDto } from '../users/dto/search-users.dto.js'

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
}
