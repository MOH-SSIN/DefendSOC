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
    @Matches(/^\d{6}$/, { message: 'The code must contain exactly 6 digits.' })
    code: string;
}