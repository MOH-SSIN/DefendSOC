import { IsNotEmpty, IsString } from 'class-validator';

export class ValidateWorkspaceDto
{
	@IsString({ message: 'access_token must be a string' })
	@IsNotEmpty({ message: 'access_token is required' })
	access_token: string;

	@IsString({ message: 'workspace_slug must be a string' })
	@IsNotEmpty({ message: 'workspace_slug is required' })
	workspace_slug: string;
}