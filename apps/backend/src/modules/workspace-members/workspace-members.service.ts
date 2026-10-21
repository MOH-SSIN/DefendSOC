import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { UpdateMemberDto } from './dto/update-member.dto.js';

@Injectable()
export class WorkspaceMembersService {
    constructor (private readonly prisma: PrismaService) {}

    private async validateMembershipExists(workspaceId: string, userId: string) {
        const membership = await this.prisma.workspaceMember.findUnique({
            where: {
                userId_workspaceId: {
                    userId: userId,
                    workspaceId: workspaceId,
                },
            },
        });

        if (!membership) {
            throw new NotFoundException(
                `User with ID '${userId}' is not a member of this workspace.`,
            );
        }

        return membership;
    }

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

    async updateMember (
        workspaceId: string,
        targetUserId: string,
        dto: UpdateMemberDto,
        currentUserId: string,
    ) {
        if (targetUserId === currentUserId) {
            throw new BadRequestException(
                'You cannot modify your own role or status in the workspace.',
            );
        }

        // const membership = await this.prisma.workspaceMember.findUnique ({
        //     where: {
        //         userId_workspaceId: {
        //             userId: targetUserId,
        //             workspaceId: workspaceId
        //         },
        //     },
        // });

        // if (!membership) {
        //     throw new NotFoundException (
        //         `User with ID '${targetUserId}' is not a member of this workspace.`,
        //     );
        // }

        await this.validateMembershipExists(workspaceId, targetUserId);

        const updatedMember = await this.prisma.workspaceMember.update({
            where: {
                userId_workspaceId: {
                    userId: targetUserId,
                    workspaceId: workspaceId,
                },
            },
            data: dto,
            include: {
                user: {
                    select: { id: true, username: true, email: true },
                },
            },
        });

        return {
            message: 'Workspace member updated successfully',
            updatedMember,
        };
    }

    async removeMember(
        workspaceId: string,
        targetUserId: string,
        currentUserId: string,
    ) {
        if (targetUserId === currentUserId) {
            throw new BadRequestException(
                'You cannot remove yourself from the workspace.',
            );
        }

        // const membership = await this.prisma.workspaceMember.findUnique ({
        //     where: {
        //         userId_workspaceId: {
        //             userId: targetUserId,
        //             workspaceId: workspaceId
        //         },
        //     },
        // });

        // if (!membership) {
        //     throw new NotFoundException (
        //         `User with ID '${targetUserId}' is not a member of this workspace.`,
        //     );
        // }

        await this.validateMembershipExists(workspaceId, targetUserId);

        await this.prisma.workspaceMember.delete ({
            where: {
                userId_workspaceId: {
                    userId: targetUserId,
                    workspaceId: workspaceId,
                },
            },
        });

        return {
                message: 'Workspace member removed successfully',
            };
    }
}
