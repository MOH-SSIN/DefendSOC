import { IsNotEmpty } from "class-validator";

export class ValidateDto
{
  @IsNotEmpty({ message: 'Email is required' })
  access_token: string;

  @IsNotEmpty({ message: 'Email is required' })
  workspace_slug: string;
}