import { Transform } from 'class-transformer';
import { IsOptional, IsString, Matches, MaxLength, MinLength, } from 'class-validator';

export class UpdateProfileDto
{
	@IsOptional()
	@IsString({ message: 'Username must be a string' })
	@MinLength(3, { message: 'Username must contain at least 3 characters' })
	@MaxLength(20, { message: 'Username cannot exceed 20 characters' })
	@Matches(/^[a-zA-Z0-9_-]+$/, { message: 'Username can only contain letters, numbers, underscores, and hyphens' })
	@Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
	username?: string;

	@IsOptional()
	@IsString({ message: 'Bio must be a string' })
	@MaxLength(150, { message: 'Bio cannot exceed 150 characters' })
	@Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
	bio?: string;
}