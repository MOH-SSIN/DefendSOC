import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { UsersService } from "../../users/users.service.js";
import { JwtPayloadDecoded } from '../../../common/interfaces/index.js';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

//hade fichier(qui represente le stategy) indique a Passport comment lire et valider le token :
@Injectable()
export class  JwtStrategy extends PassportStrategy(Strategy)
{
    constructor(
        private readonly usersService: UsersService,
        configService: ConfigService,
    )
    {
        super(
        {
            jwtFromRequest: ExtractJwt.fromExtractors(
                [
                    (request : Request) => request?.cookies?.access_token ?? null,
                ]
            ),
            ignoreExpiration: false,
            secretOrKey: configService.getOrThrow<string>('JWT_SECRET')
        });
    }

    //voila une fois token valide cette methode appelee auto
    async validate(payload: JwtPayloadDecoded)
    {
        if (payload.purpose === '2fa')
            throw new UnauthorizedException('Invalid access token.');

        const user = await this.usersService.findById(payload.sub);

        if (!user)
            throw new UnauthorizedException('Utilisateur non trouvé ou token invalide');

        const isRevoked = await this.usersService.isTokenRevoked(payload.jti);

        if (isRevoked)
        {
            throw new UnauthorizedException('token revoked');
        }
        
        return { 
            userId: user.id, 
            email: user.email, 
            username: user.username,
            jti :payload.jti,
            exp: payload.exp,
        };
    }
}

/*
    Pour l'instant, le changement concerne uniquement la lecture du JWT.
    Nous traiterons ensuite le logout pour révoquer le token et effacer le cookie.
*/