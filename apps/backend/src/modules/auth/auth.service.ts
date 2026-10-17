import { ConflictException , Injectable } from '@nestjs/common';
import { SignupDto } from "./dto/signup.dto.js";
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class AuthService {

    constructor(private readonly prisma: PrismaService) {}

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
}
