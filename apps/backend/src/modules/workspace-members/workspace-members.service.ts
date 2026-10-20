import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotFoundError } from 'rxjs';
import { count } from 'console';

@Injectable()
export class WorkspaceMembersService {
    constructor (private readonly prisma: PrismaService) {}

    async findAll(workspaceId: string) {
        const workspace = await this.prisma.workspace.findUnique({
            where: { id: workspaceId},
        });
        if (!workspace) {
            throw new NotFoundException(`Workspace with ID '${workspaceId}' not found.`);
        }

        const members = await this.prisma.workspaceMember.findMany({
            where: {workspaceId},
            select: {
                id: true,
                role: true,
                status: true,
                createdAt: true,
                user: {
                    select: {
                        id: true,
                        username: true,
                        email: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'asc',
            },
        });

        return {
            message: 'Workspace members retrieved successfully',
            count: members.length,
            members,
        };
    }
}
