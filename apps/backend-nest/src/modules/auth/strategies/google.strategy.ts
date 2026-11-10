import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, Profile } from 'passport-google-oauth20';
import { ConfigService } from '@nestjs/config';
import { OAuthProfile } from '../../../common/interfaces/oauth-profile.interface.js';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google')
{
    constructor(configService: ConfigService)
    {
        super(
            {
                clientID: configService.getOrThrow<string>('GOOGLE_CLIENT_ID'),
                clientSecret: configService.getOrThrow<string>('GOOGLE_CLIENT_SECRET'),
                callbackURL: configService.getOrThrow<string>('GOOGLE_CALLBACK_URL'),
                scope: ['openid', 'email', 'profile'],
            });
    }

    // Appelée par Passport quand Google a répondu : on transforme le profil
    validate(
        _accessToken: string,
        _refreshToken: string,
        profile: Profile,
    ): OAuthProfile
    {
        const email = profile.emails?.[0]?.value;
        const emailVerified = profile._json?.email_verified === true;

        if (!profile.id || !email || !emailVerified)
            throw new UnauthorizedException('Google account is not valid');

        return {
            provider: 'google',
            providerId: profile.id,
            email,
            emailVerified,
            name : profile.displayName || null,
            avatarUrl: profile.photos?.[0]?.value || null
        }
    }
}