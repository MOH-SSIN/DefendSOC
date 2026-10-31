import {
    IsNotEmpty,
    IsOptional,
    IsString,
    Matches
} from 'class-validator';

export class DisableTwoFactorDto
{
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    password?: string;

    @IsString()
    @Matches(/^(\d{6}|\d{8})$/, { message: 'The code must contain 6 or 8 digits.' })
    code: string;
}