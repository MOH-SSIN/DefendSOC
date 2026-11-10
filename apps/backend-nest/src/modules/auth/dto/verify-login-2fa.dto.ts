import { IsString, Matches } from 'class-validator';

export class VerifyLogin2faDto
{
    @IsString()
    @Matches(/^\d{6}$/, { message: 'The code must contain exactly 6 digits.'})
    code: string;
}

/*
    tempToken : prouve que l'utilisateur a deja reussi sa premiere authentification.
    code : contient le code TOTP a 6 chiffres ou le backup code a 8 chiffres.
*/