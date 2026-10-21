import { Injectable ,ConflictException , UnauthorizedException} from '@nestjs/common';
import { LoginDto } from "./dto/login.dto.js";
import { SignupDto } from "./dto/signup.dto.js";
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service.js';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';

@Injectable()
export class AuthService
{
    constructor(
        private readonly usersService: UsersService ,
        private readonly jwtService: JwtService
    ) {}

    // login method
    async signup(dto: SignupDto)
    {
        const user = await this.usersService.create(dto);

        const payload: JwtPayload = {
            sub : user.id,
            username : user.username,
            email : user.email
        }

        const accessToken = await this.jwtService.signAsync(payload);

        return {
            message: 'User registered successfully',
            accessToken: accessToken,
            user: {
                id: user.id,
                email: user.email,
                username: user.username,
            } 
        };
    }

    // login method
    async login(dto: LoginDto)
    {
        const user = await this.usersService.validateUser(dto.email, dto.password);

        // Generate a JWT token
        const pload : JwtPayload = { 
            sub: user.id,
            email: user.email,
            username: user.username
        };

        const accessToken = await this.jwtService.signAsync(pload);

        //return response with the access token
        return {
            message: 'Login successful.',
            accessToken: accessToken,
            user: {
                id: user.id,
                email: user.email,
                username: user.username,
            }
            //ou faire ca `user`
        };
    }
}
