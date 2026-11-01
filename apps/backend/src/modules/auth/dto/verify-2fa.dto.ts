
import { IsString, Matches } from 'class-validator';

export class VerifyTwoFactorSetupDto
{
    @IsString()
    @Matches(/^\d{6}$/, { message: 'The code must contain exactly 6 digits.'})
    code: string;
}