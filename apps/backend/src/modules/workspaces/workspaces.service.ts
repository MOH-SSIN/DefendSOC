import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateWorkspaceDto } from './dto/create-workspace.dto.js';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto.js';

@Injectable()
export class WorkspacesService {
    constructor (private readonly prisma: PrismaService) {}

    async create(userId: string, dto: CreateWorkspaceDto) {
        const baseSlug = dto.name
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-');

        // Add a short random suffix to prevent exact duplicate conflicts
        const slug = `${baseSlug}-${Math.random().toString(36).substring(2, 7)}`;

        // Check if a workspace with this slug already exists (for safety)
        const existing = await this.prisma.workspace.findUnique({
            where: { slug },
        });

        if (existing) {
            throw new ConflictException('A workspace with this name generated a duplicate identifier. Please try again.');
        }

        // Prisma Transaction: Create the Workspace + Add the creator as a WorkspaceMember (ADMIN)
        const result = await this.prisma.$transaction(async (tx) => {

            // Create the workspace record
            const workspace = await tx.workspace.create({
                data: {
                    name: dto.name,
                    slug,
                    description: dto.description,
                    ownerId: userId,
                },
            });

            // Automatically create the WorkspaceMember link with an ADMIN role
            await tx.workspaceMember.create({
                data: {
                    userId: userId,
                    workspaceId: workspace.id,
                    role: 'ADMIN',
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
                        userId: userId,
                    },
                },
            },
            include: {
                members: {
                    where: { userId: userId },
                    select: { role: true, status: true},
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        })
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

        try {
            const updatedWorkspace = await this.prisma.workspace.update({
                where: { id: workspaceId },
                data: dto,
            });
            return { message: 'Workspace updated successfully', workspace: updatedWorkspace };
        } catch (error: any) {
            if (error.code === 'P2025') {
                throw new NotFoundException(`Workspace with ID '${workspaceId}' not found.`);
            }
            throw error;
        }
    }

    async remove(workspaceId: string) {

        await this.prisma.workspace.delete({
            where: { id: workspaceId },
        });

        return {
            message: 'Workspace deleted successfully',
            id: workspaceId,
        };
    }
}
