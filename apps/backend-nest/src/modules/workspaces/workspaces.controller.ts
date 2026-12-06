import { Controller, Post, Get, Patch, Delete, Param, Body, ParseUUIDPipe, UseGuards, Res, HttpCode, HttpStatus } from '@nestjs/common';
import { WorkspacesService } from './workspaces.service.js';
import { CreateWorkspaceDto } from './dto/create-workspace.dto.js';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { WorkspaceRolesGuard } from '../../common/guards/workspace-roles.guard.js';
import type { Response } from 'express';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';

@Controller('workspaces')
// JwtAuthGuard first so req.user exists for the per-user tracker (app.module)
@UseGuards(JwtAuthGuard, ThrottlerGuard)
export class WorkspacesController {
    constructor (private readonly workspacesService: WorkspacesService) {}

    @Post()
    @Throttle({ default: { limit: 5, ttl: 60_000 } })
    @HttpCode(HttpStatus.CREATED)
    async create(
        @CurrentUser('userId') userId: string,
        @Body() createWorkspacesDto: CreateWorkspaceDto
    ) {
        return this.workspacesService.create(userId, createWorkspacesDto);
    }

    @Get()
    @HttpCode(HttpStatus.OK)
    async findAll(@CurrentUser('userId') userId: string) {
        return this.workspacesService.findAllForUser(userId);
    }

    @Get(':id')
    @UseGuards(WorkspaceRolesGuard)
    @HttpCode(HttpStatus.OK)
    async findOne(
        @Param('id', ParseUUIDPipe) workspaceId: string,
    ) {
        return this.workspacesService.findOneById(workspaceId);
    }

    @Patch(':id')
    @UseGuards(WorkspaceRolesGuard)
    @Roles('OWNER')
    @HttpCode(HttpStatus.OK)
    async update(
        @Param('id', ParseUUIDPipe) workspaceId: string,
        @Body() dto: UpdateWorkspaceDto,
    ) {
        return this.workspacesService.update(workspaceId, dto);
    }

    @Delete(':id')
    @UseGuards(WorkspaceRolesGuard)
    @Roles('OWNER')
    @HttpCode(HttpStatus.OK)
    async remove(
        @Param('id', ParseUUIDPipe) workspaceId: string,
    ) {
        return this.workspacesService.remove(workspaceId);
    }

    @Get(':id/download-script')
    @Throttle({ default: { limit: 5, ttl: 60_000 } })
    @UseGuards(WorkspaceRolesGuard)
    @Roles('OWNER')
    @HttpCode(HttpStatus.OK)
    async downloadScript(
        @Param('id', ParseUUIDPipe) workspaceId: string,
        @Res() res: Response,
    ) {
        const scriptContent = await this.workspacesService.generatePersonalizedScript(workspaceId);

        res.setHeader('Content-Type', 'text/x-sh');
        res.setHeader('Content-Disposition', 'attachment; filename="defendsoc-agent.sh"');
        res.send(scriptContent);
    }
}
