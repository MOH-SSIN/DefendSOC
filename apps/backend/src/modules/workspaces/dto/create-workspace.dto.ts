import { Transform } from 'class-transformer';
import { IsString, IsNotEmpty, IsOptional, MaxLength, MinLength } from 'class-validator';

export class CreateWorkspaceDto {
  @IsString({ message: 'Workspace name must be a string.' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsNotEmpty({ message: 'Workspace name is required.' })
  @MinLength(3, { message: 'Workspace name must be at least 3 characters long.' })
  @MaxLength(50, { message: 'Workspace name cannot exceed 50 characters.' })
  name: string;

  @IsString({ message: 'Description must be a string.' })
  @IsOptional()
  @MaxLength(255, { message: 'Description cannot exceed 255 characters.' })
  description?: string;
}
