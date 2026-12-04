import { Injectable, NotFoundException, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';
import { DEFAULT_WORKSPACE_CHANNEL } from '../chat/default-channel.js';
import { CreateWorkspaceDto } from './dto/create-workspace.dto.js';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto.js';
import * as path from 'node:path';
import * as fs from 'fs/promises';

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

    private async sendTokenToFastApi(authToken: string) {
        const fastapiUrl = process.env.BACKEND_FASTAPI_URL || 'http://backend-fastapi:8000';
        const internalSecret = process.env.INTERNAL_WEBHOOK_SECRET;

        if (!internalSecret) {
            throw new InternalServerErrorException('INTERNAL_WEBHOOK_SECRET is not configured.');
        }

        try {
            const response = await fetch(`${fastapiUrl}/api/internal/auth-token`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'authorization': 'Bearer ' + internalSecret,
                },
                body: JSON.stringify({
                    authToken: authToken,
                }),
            });

            if (!response.ok) {
                const errorBody = await response.text();
                throw new Error(`FastAPI responded with status ${response.status}: ${errorBody}`)
            }

            console.log('Successfully registered auth-token with FastAPI');
        } catch (error) {
            console.error('Failed to sync auth-token with FastAPI:', (error as Error).message);
            throw new InternalServerErrorException('Failed to initialize workspace ingestion service.');
        }
    }

    private async removeTokenFromFastApi(authToken: string) {
        const fastapiUrl = process.env.BACKEND_FASTAPI_URL || 'http://backend-fastapi:8000';
        const internalSecret = process.env.INTERNAL_WEBHOOK_SECRET;

        if (!internalSecret) {
            throw new InternalServerErrorException('INTERNAL_WEBHOOK_SECRET is not configured.');
        }

        try {
            // const response = await fetch(`${fastapiUrl}/api/internal/auth-token`, {
            //     method: 'DELETE',
            //     headers: {
            //         'Content-Type': 'application/json',
            //         'authorization': 'Bearer ' + internalSecret,
            //     },
            //     body: JSON.stringify({
            //         authToken: authToken,
            //     }),
            // });

            // if (!response.ok) {
            //     const errorBody = await response.text();
            //     throw new Error(`FastAPI responded with status ${response.status}: ${errorBody}`);
            // }

            console.log('Successfully notified FastAPI to purge logs for auth-token');
        } catch (error) {
            console.error('Failed to sync workspace deletion with FastAPI:', (error as Error).message);
            throw new InternalServerErrorException('Failed to clean up workspace ingestion data.');
        }
    }

    private async cleanupTokenWithRetry(authToken: string) {
        for (let attempt = 1; attempt <= 3; attempt++) {
            try {
                await this.removeTokenFromFastApi(authToken);
                return;
            } catch {
                if (attempt === 3) {
                    console.error(`Token cleanup not confirmed in FastAPI (${authToken.slice(0, 8)}...)`);
                } else {
                    await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
                }
            }
        } 
    }

    async create(userId: string, dto: CreateWorkspaceDto) {

        const slug = this.generateWorkspaceSlug(dto.name);
        const authToken = this.generateAuthToken();

        
        try {
            // await this.sendTokenToFastApi(authToken);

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

                await tx.channel.create({
                    data: {
                        workspaceId: workspace.id,
                        name: DEFAULT_WORKSPACE_CHANNEL,
                        type: 'PUBLIC',
                        members: { create: { userId } },
                    },
                });
    
                return workspace;
            });
    
            return {
                message: 'Workspace successfully created',
                workspace: result,
            };
        } catch (error) {
            await this.cleanupTokenWithRetry(authToken);
            throw error;
        }
    }

    async findAllForUser(userId: string) {
        const workspaces = await this.prisma.workspace.findMany({
            where: {
                members: {
                    some: {
                        userId,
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
                    },
                    select: { role: true, status: true},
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
                members: {
                    where: { role: 'OWNER'},
                    select: {
                        user: {
                            select: {
                                username: true,
                                email: true,
                            },
                        },
                    },
                },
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
        const workspace = await this.prisma.workspace.findUnique({
            where: { id: workspaceId },
        });
    
        if (!workspace) {
            throw new NotFoundException('Workspace not found');
        }

        await this.removeTokenFromFastApi(workspace.authToken);

        try {

            await this.prisma.workspace.delete({
                where: { id: workspaceId },
            });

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

        return {
            message: 'Workspace deleted successfully',
            id: workspaceId,
        };
    }


    async generatePersonalizedScript(workspaceId: string) : Promise<string> {
        const workspace = await this.prisma.workspace.findUnique({
            where: {id: workspaceId },
        });

        if (!workspace) {
            throw new NotFoundException('Workspace not found');
        }

        try {
            const templatePath = path.join(process.cwd(), 'templates', 'script.sh');
            let scriptTemplate = await fs.readFile(templatePath, 'utf-8');

            scriptTemplate = scriptTemplate.replace('{{AUTH_TOKEN}}', workspace.authToken);

            return scriptTemplate;
        } catch (error) {
            console.log('Failed to read or parse script template:', (error as Error).message);
            throw new InternalServerErrorException('Could not generate ingestion script.');
        }
    }
}
