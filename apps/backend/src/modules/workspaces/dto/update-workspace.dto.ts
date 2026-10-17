import { PartialType } from '@nestjs/mapped-types'
import { CreateWorkspaceDto } from './create-workspace.dto.js'

// '@nestjs/mapped-types' Provides DTO utility helpers like PartialType and PickType to avoid code duplication

export class UpdateWorkspaceDto extends PartialType(CreateWorkspaceDto) {}
