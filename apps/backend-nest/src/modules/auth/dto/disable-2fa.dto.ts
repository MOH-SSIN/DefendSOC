import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength
} from 'class-validator';

export class DisableTwoFactorDto
{
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    @MaxLength(64, { message: 'Password cannot exceed 64 characters' })
    password?: string;

    @IsString()
    @Matches(/^\d{6}$/, { message: 'The code must contain exactly 6 digits.'})
    code: string;
}