import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer'
import { InvitationRole } from 'database-nest';

export class CreateInvitationDto {
  @IsEmail()
  @IsNotEmpty()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  email: string;

  @IsEnum(InvitationRole)
  @IsNotEmpty()
  role: InvitationRole;

  @IsOptional()
  @IsString()
  @MaxLength(255, { message: 'Message cannot exceed 255 characters.' })
  message?: string;
}
