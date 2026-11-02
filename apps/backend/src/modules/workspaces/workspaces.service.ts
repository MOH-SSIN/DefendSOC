import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateWorkspaceDto } from './dto/create-workspace.dto.js';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto.js';

@Injectable()
export class WorkspacesService {
    constructor (private readonly prisma: PrismaService) {}

    private generateWorkspaceSlug(name: string): string {
        const baseSlug = name
            .normalize('NFKD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9\s-]/g, '')
            .replace(/[\s-]+/g, '-')
            .replace(/^-+|-+$/g, '');

        if (!baseSlug) {
            throw new BadRequestException(
                'Workspace name must contain at least one letter or number.',
            );
        }

        const suffix = randomBytes(4).toString('hex');

        return `${baseSlug}-${suffix}`;
    }

    private generateAuthToken(): string {
        return randomBytes(32).toString('hex');
    }

    async create(userId: string, dto: CreateWorkspaceDto) {

        const slug = this.generateWorkspaceSlug(dto.name);
        const authToken = this.generateAuthToken();

        const result = await this.prisma.$transaction(async (tx) => {

            const workspace = await tx.workspace.create({
                data: {
                    name: dto.name,
                    slug,
                    description: dto.description,
                    authToken,
                    ownerId: userId,
                },
            });

            await tx.workspaceMember.create({
                data: {
                    userId: userId,
                    workspaceId: workspace.id,
                    role: 'OWNER',
                    status: 'ACTIVE',
                },
            });

            return workspace;
        });

        return {
            message: 'Workspace successfully created',
            workspace: result,
        };
    }

    async findAllForUser(userId: string) {
        const workspaces = await this.prisma.workspace.findMany({
            where: {
                members: {
                    some: {
                        userId,
                        status: 'ACTIVE',
                    },
                },
            },
            select: {
                id: true,
                name: true,
                slug: true,
                description: true,
                createdAt: true,
                updatedAt: true,
                members: {
                    where: {
                        userId,
                        status: 'ACTIVE',
                    },
                    select: { role: true },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        return {
            message: 'Workspaces retrieved successfully',
            count: workspaces.length,
            workspaces,
        };
    }

    async findOneById(workspaceId: string) {

        const workspace = await this.prisma.workspace.findUnique({
            where: { id: workspaceId },
            select: {
                id: true,
                name: true,
                description: true,
                createdAt: true,
                updatedAt: true,
            },
        });

        if (!workspace) {
            throw new NotFoundException(`Workspace with ID '${workspaceId}' not found.`);
        }

        return {
            message: 'Workspace retrieved successfully',
            workspace,
        };
    }

    async update(workspaceId: string, dto: UpdateWorkspaceDto) {

        if (dto.name === undefined && dto.description === undefined) {
            throw new BadRequestException(
                'At least one field (name or description) must be provided.',
            );
        }
        const existingWorkspace = await this.prisma.workspace.findUnique({
            where: { id: workspaceId },
            select: { name: true },
        });

        if (!existingWorkspace) {
            throw new NotFoundException(
                `Workspace with ID '${workspaceId}' not found.`,
            );
        }

        const nameChanged =
            dto.name !== undefined &&
            dto.name !== existingWorkspace.name;

        const updatedWorkspace = await this.prisma.workspace.update({
            where: { id: workspaceId },
            data: {
                ...dto,
                ...(nameChanged
                    ? {
                        slug: this.generateWorkspaceSlug(dto.name!),
                    }
                    : {}),
            },
            select: {
                id: true,
                name: true,
                slug: true,
                description: true,
                createdAt: true,
                updatedAt: true,
            },
        });

        return {
            message: 'Workspace updated successfully',
            workspace: updatedWorkspace,
        };
    }

    async remove(workspaceId: string) {
        try {
            await this.prisma.workspace.delete({
                where: { id: workspaceId },
            });

            return {
                message: 'Workspace deleted successfully',
                id: workspaceId,
            };
        } catch (error: unknown) {
            if (
                typeof error === 'object' &&
                error !== null &&
                'code' in error &&
                error.code === 'P2025'
            ) {
                throw new NotFoundException(
                    `Workspace with ID '${workspaceId}' not found.`,
                );
            }

            throw error;
        }
    }
}