import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { UpdateMemberDto } from './dto/update-member.dto.js';
import { WorkspaceRole } from 'database';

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

    async findAll(workspaceId: string, requesterRole: WorkspaceRole) {
        const workspace = await this.prisma.workspace.findUnique({
            where: { id: workspaceId},
        });
        if (!workspace) {
            throw new NotFoundException(`Workspace with ID '${workspaceId}' not found.`);
        }

        const members = await this.prisma.workspaceMember.findMany({
            where: {
                workspaceId,
                ...(requesterRole === 'ANALYST'
                    ? { status: 'ACTIVE' }
                    : {}),
            },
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
        requesterRole: WorkspaceRole,
    ) {
        if (targetUserId === currentUserId) {
            throw new BadRequestException(
                'You cannot modify your own role or status.',
            );
        }

        if (dto.role === undefined && dto.status === undefined) {
            throw new BadRequestException(
                'At least one field (role or status) must be provided.',
            );
        }

        const targetMember = await this.validateMembershipExists(
            workspaceId,
            targetUserId,
        );

        if (targetMember.role === 'OWNER') {
            throw new BadRequestException(
                'The workspace OWNER cannot be modified.',
            );
        }

        if (requesterRole === 'SOC_ADMIN') {

            if (dto.role !== undefined) {
                throw new BadRequestException(
                    'SOC_ADMIN cannot change member roles.',
                );
            }

            if (targetMember.role !== 'ANALYST') {
                throw new BadRequestException(
                    'SOC_ADMIN can only modify ANALYST members.',
                );
            }
        }

        if (requesterRole === 'OWNER' && dto.role === 'OWNER') {
            throw new BadRequestException(
                'You cannot assign the OWNER role to another member.',
            );
        }

        if (
            requesterRole === 'OWNER' &&
            dto.role === 'SOC_ADMIN' &&
            targetMember.role !== 'SOC_ADMIN'
        ) {
            const existingAdmin = await this.prisma.workspaceMember.findFirst({
                where: {
                    workspaceId,
                    role: 'SOC_ADMIN',
                },
            });

            if (existingAdmin) {
                throw new BadRequestException(
                    'This workspace already has a SOC_ADMIN.',
                );
            }
        }

        const updatedMember = await this.prisma.workspaceMember.update({
            where: {
                userId_workspaceId: {
                    userId: targetUserId,
                    workspaceId,
                },
            },
            data: dto,
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        email: true,
                    },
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
        requesterRole: WorkspaceRole,
    ) {
        if (targetUserId === currentUserId) {
            throw new BadRequestException(
                'You cannot remove yourself from the workspace.',
            );
        }

        const targetMember = await this.validateMembershipExists(
            workspaceId,
            targetUserId,
        );

        if (targetMember.role === 'OWNER') {
            throw new BadRequestException(
                'The workspace OWNER cannot be removed.',
            );
        }

        if (
            requesterRole === 'SOC_ADMIN' &&
            targetMember.role !== 'ANALYST'
        ) {
            throw new BadRequestException(
                'SOC_ADMIN can only remove ANALYST members.',
            );
        }

        await this.prisma.workspaceMember.delete({
            where: {
                userId_workspaceId: {
                    userId: targetUserId,
                    workspaceId,
                },
            },
        });

        return {
            message: 'Workspace member removed successfully',
        };
    }
}
