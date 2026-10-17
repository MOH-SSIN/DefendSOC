import { Controller ,Post, Body , HttpCode, HttpStatus } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { SignupDto } from './dto/signup.dto.js';
import { LoginDto } from './dto/login.dto.js';

@Controller('auth')
export class AuthController {

    //Inject the AuthService into the controller
    constructor(private readonly authService: AuthService) {}

    //ROUTE: POST /api/v1/auth/signup
    @Post('signup')
    async signup(@Body() dto: SignupDto)
    {
        return await this.authService.signup(dto);
    }

    //ROUTE: POST /api/v1/auth/login
    @Post('login')
    @HttpCode(HttpStatus.OK)
    async login(@Body() dto: LoginDto)
    {
        return await this.authService.login(dto);
    }
}
