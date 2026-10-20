import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { UsersService } from "../../users/users.service.js";

export interface JwtPayload {
    sub: string,
    email: string,
    username: string
}

//hade fichier(qui represente le stategy) indique a Passport comment lire et valider le token :
@Injectable()
export class  JwtStrategy extends PassportStrategy(Strategy)
{
    constructor(private readonly usersService: UsersService)
    {
        super(
        {
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(), // Récupère le token dans le header "Authorization: Bearer <token>"
            ignoreExpiration: false, // Refuse les tokens expiré
            secretOrKey: process.env.JWT_SECRET || 'super-secret-key', // Clé secrète (à mettre en variable d'environnement)
        });
    }

    //voila une fois token valide cette methode appelee auto
    async validate(payload: { sub: string; email: string })
    {
        const user = await this.usersService.findById(payload.sub);

        if (!user)
            throw new UnauthorizedException('Utilisateur non trouvé ou token invalide');
        
        return { 
            userId: user.id, 
            email: user.email, 
            username: user.username 
        };
    }
}