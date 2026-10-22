import {
    Injectable,
    UnauthorizedException,
    BadRequestException,
} from '@nestjs/common';
import { LoginDto } from "./dto/login.dto.js";
import { SignupDto } from "./dto/signup.dto.js";
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service.js';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { EmailService } from '../email/email.service.js';
import * as bcrypt from 'bcrypt';
import { VerifyEmailDto } from './dto/verify-email.dto.js';

@Injectable()
export class AuthService
{
    constructor(
        private readonly usersService: UsersService ,
        private readonly jwtService: JwtService,
        private readonly emailService: EmailService,
    ) {}

    // login method
    async signup(dto: SignupDto)
    {
        //hana ghadi Ngenerer un code OTP a 6 chiffres 
        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

        //l'expiration a 2 minutes
        const otpExpiresAt = new Date(Date.now() + 2 * 60 * 1000);

        const otpHash = await bcrypt.hash(otpCode, 10);

        const user = await this.usersService.create(
            dto,
            otpHash,
            otpExpiresAt
        );

        //Envoyer OTP par e-mail
        await this.emailService.sendEmail(
            user.email,//to
            'Verify your email address',//subject
            `Your verification code is ${otpCode}. It expires in 2 minutes.`,//text
        )

        return {
            message: 'Account created. Please check your email to verify your account.',
        };
    }

    // login method
    async login(dto: LoginDto)
    {
        const user = await this.usersService.validateUser(dto.email, dto.password);

        if (!user.isEmailVerified)
        {
            throw new UnauthorizedException('Please verify your email before logging in.');
        }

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

    //verifyEmail methode
    async verifyEmail(dto :VerifyEmailDto)
    {
        const user = await this.usersService.findByEmail(dto.email);

        if (!user)
        {
            throw new BadRequestException('Invalid verification request');
        }

        if (user.isEmailVerified)
        {
            throw new BadRequestException('Email is already verified');
        }

        if (!user.otpCode || !user.otpExpiresAt || user.otpExpiresAt.getTime() <= Date.now())
        {
            throw new BadRequestException('Invalid or expired verification code');
        }

        const isCodeValid = await bcrypt.compare(dto.code, user.otpCode);

        if (!isCodeValid)
        {
            throw new BadRequestException('Invalid or expired verification code');
        }

        await this.usersService.markEmailAsVerified(user.id);

        return {
            message : 'Email verified successfully. You can now log in.',
        }
    }
}
