import { Controller } from '@nestjs/common';
import { UsersService } from './users.service.js'

/*Le UsersController ne gère que les actions des utilisateurs déjà connectés (protégées par un token JWT).*/

@Controller('users')
export class UsersController{

    constructor (private readonly userServie : UsersService) {}

}
