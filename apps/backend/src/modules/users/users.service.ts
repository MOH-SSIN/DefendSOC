import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js'; // Adjust path if needed

@Injectable()
export class UsersService {
    constructor(private readonly prisma: PrismaService) { }

    async searchUsers(searchQuery: string) {
        const cleanQuery = searchQuery?.trim(); // Guard
        if (!cleanQuery || cleanQuery.length === 0) {
            return [];
        }
        return await this.prisma.user.findMany({
            where: {
                username: {
                    contains: cleanQuery,
                    mode: 'insensitive', // ensures that typing "bader" will correctly find "Admin_Bader"
                },
            },
            select: {
                id: true,
                username: true,
                avatarUrl: true,
            },
            take: 10, // to prevent massive payloads (10 is a reasonable limit for a dropdown search)
            orderBy: {
                username: 'asc', // the results are sorted alphabetically ascending by username
            },
        });
    }
}