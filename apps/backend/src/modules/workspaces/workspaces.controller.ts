import { Controller, Post, Get, Patch, Delete, Param, Body, ParseUUIDPipe, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { WorkspacesService } from './workspaces.service.js';
import { CreateWorkspaceDto } from './dto/create-workspace.dto.js';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js'; // 👈 Fixed casing
import { MockAuthGuard } from '../../common/guards/mock-auth.guard.js';
import { WorkspaceRolesGuard } from '../../common/guards/workspace-roles.guard.js';

@Controller('workspaces')
@UseGuards(MockAuthGuard)
export class WorkspacesController {
    constructor (private readonly workspacesService: WorkspacesService) {}

    @Post()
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
    @Roles('ADMIN')
    @HttpCode(HttpStatus.OK)
    async update(
        @Param('id', ParseUUIDPipe) workspaceId: string,
        @Body() dto: UpdateWorkspaceDto,
    ) {
        return this.workspacesService.update(workspaceId, dto);
    }

    @Delete(':id')
    @UseGuards(WorkspaceRolesGuard)
    @Roles('ADMIN')
    @HttpCode(HttpStatus.OK)
    async remove(
        @Param('id', ParseUUIDPipe) workspaceId: string,
    ) {
        return this.workspacesService.remove(workspaceId);
    }
}
