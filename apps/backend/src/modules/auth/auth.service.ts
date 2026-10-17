import { Injectable ,ConflictException , UnauthorizedException} from '@nestjs/common';
import { LoginDto } from "./dto/login.dto.js";
import { SignupDto } from "./dto/signup.dto.js";
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class AuthService {

    constructor(
        private readonly prisma: PrismaService ,
        private readonly jwtService: JwtService
    ) {}

    // login method
    async signup(dto: SignupDto) {
    
        const { email, username, password } = dto;
        
        // Check if the user already exists
        const existingUser = await this.prisma.user.findFirst({
            where: {
                OR: [
                    { email: email },
                    { username: username }
                ]
            }
        });
        if (existingUser) {
            if (existingUser.email === email) {
                throw new ConflictException('An user with this email already exists.');
            } else {
                throw new ConflictException('An user with this username already exists.');
            }
        }

        // Hash the password
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // Create the new user
        const newUser = await this.prisma.user.create({
            data: {
                email: email,
                username: username,
                passwordHash: passwordHash
            }
            ,select: {
                id: true,
                email: true,
                username: true,
                createdAt: true,
            }
        });
     
        return {
            message: 'User created successfully.',
            user: newUser
        }
    }

    // login method
    async login(dto: LoginDto) {
        const { email, password } = dto;
        
        // Find the user by email
        const user = await this.prisma.user.findUnique({
            where: { email: email }
        });

        if (!user || !user.passwordHash)
        {
            throw new UnauthorizedException('Invalid email or password.');
        }

        // Verify the password
        const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

        if (!isPasswordValid) {
            throw new UnauthorizedException('Invalid email or password.');
        }

        // Generate a JWT token
        const pload = { 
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
        };
    }
}
