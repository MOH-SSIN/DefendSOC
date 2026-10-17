import { Controller, Post, Get, Patch, Delete, Param, Body, ParseUUIDPipe, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { WorkspacesService } from './workspaces.service.js';
import { CreateWorkspaceDto } from './dto/create-workspace.dto.js';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto.js';
import { MockAuthGuard } from '../../common/guards/mock-auth.guard.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';

@Controller('workspaces')
export class WorkspacesController {
    constructor (private readonly workspacesService: WorkspacesService) {}

    @Post()
    @HttpCode(HttpStatus.CREATED)
    @UseGuards(MockAuthGuard)
    async create(
        @CurrentUser('userId') userId: string,
        @Body() createWorkspacesDto: CreateWorkspaceDto
    ) {
        return this.workspacesService.create(userId, createWorkspacesDto);
    }

    @Get()
    @HttpCode(HttpStatus.OK)
    @UseGuards(MockAuthGuard)
    async findAll(@CurrentUser('userId') userId: string) {
        return this.workspacesService.findAllForUser(userId);
    }

    @Get(':id')
    @HttpCode(HttpStatus.OK)
    @UseGuards(MockAuthGuard)
    async findOne(
        @CurrentUser('userId') userId: string,
        @Param('id', ParseUUIDPipe) workspaceId: string,
    ) {
        return this.workspacesService.findOneById(workspaceId, userId);
    }

    @Patch(':id')
    @HttpCode(HttpStatus.OK)
    @UseGuards(MockAuthGuard)
    async update(
        @CurrentUser('userId') userId: string,
        @Param('id', ParseUUIDPipe) workspaceId: string,
        @Body() updateWorkspaceDto: UpdateWorkspaceDto,
    ) {
        return this.workspacesService.update(workspaceId, userId, updateWorkspaceDto);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.OK)
    @UseGuards(MockAuthGuard)
    async remove(
        @CurrentUser('userId') userId: string,
        @Param('id', ParseUUIDPipe) workspaceId: string,
    ) {
        return this.workspacesService.remove(workspaceId, userId);
    }
}
