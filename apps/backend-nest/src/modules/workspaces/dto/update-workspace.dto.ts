import { PartialType } from '@nestjs/mapped-types'
import { ValidateIf } from 'class-validator';
import { CreateWorkspaceDto } from './create-workspace.dto.js'

// '@nestjs/mapped-types' Provides DTO utility helpers like PartialType and PickType to avoid code duplication

export class UpdateWorkspaceDto extends PartialType(CreateWorkspaceDto) {
    @ValidateIf((_object, value) => value !== undefined)
    name?: string;

    @ValidateIf((_object, value) => value !== undefined && value !== null)
    description?: string;
}