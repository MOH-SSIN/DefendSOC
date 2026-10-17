import { Body ,Post ,Controller } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { SignupDto } from './dto/signup.dto.js';

@Controller('auth')
export class AuthController {

    //Inject the AuthService into the controller
    constructor(private readonly authService: AuthService) {}

    @Post('signup')
    async signup(@Body() dto: SignupDto) {
        return await this.authService.signup(dto);
    }
}
