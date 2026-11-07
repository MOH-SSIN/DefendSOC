import { IsString, Matches } from 'class-validator';

export class VerifyLogin2faDto
{
    @IsString()
    tempToken: string;

    @IsString()
    @Matches(/^(\d{6}|\d{8})$/, { message: 'The code must contain 6 or 8 digits.' })
    code: string;
}

/*
    tempToken : prouve que l'utilisateur a deja reussi sa premiere authentification.
    code : contient le code TOTP a 6 chiffres ou le backup code a 8 chiffres.
*/