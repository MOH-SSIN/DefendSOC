
import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { randomUUID } from 'crypto';

@Injectable()
export class GoogleAuthGuard extends AuthGuard('google')
{
    private isCallback(req: any): boolean
    {
        const path = req.path.replace(/\/+$/, '').toLowerCase();
        return path.endsWith('/google/callback');
    }

    async canActivate(context: ExecutionContext)
    {
        const req = context.switchToHttp().getRequest();
        const res = context.switchToHttp().getResponse();

        //User starts Google login
        if (!this.isCallback(req))
        {
            const state = randomUUID();

            res.cookie('oauth_state', state, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                maxAge: 5 * 60 * 1000,
            });

            req.oauthState = state;
        }
        //Google redirects the user back
        else
        {
            const receivedState = req.query.state;
            const savedState = req.cookies?.oauth_state;

            // res.clearCookie('oauth_state');
            // if (!receivedState || receivedState !== savedState)
            //     throw new UnauthorizedException('Invalid OAuth state');
            
            if (!receivedState || receivedState !== savedState)
            {
                req.oauthError = 'invalid_state';
                return true;// hna bach n3awd raj3o page login !!! ila kan state ghalate
            }
            res.clearCookie('oauth_state');
        }

        const result = (await super.canActivate(context)) as boolean;
        return result;
    }

    getAuthenticateOptions(context: ExecutionContext)
    {
        const req = context.switchToHttp().getRequest();

        // Send state only when starting OAuth
        if (this.isCallback(req))
            return {};

        return { state: req.oauthState };
    }

    // voila hna ila kan chi error technique wala user anuler ou acessmakin alors kan redirger apers ver slogin via une error 
    handleRequest(err: any, user: any, _info: any, context: ExecutionContext)
    {
        if (err || !user)
        {
            const req = context.switchToHttp().getRequest();

            req.oauthError = (err) ? 'oauth_failed' : 'access_denied';

            return null;
        }

        return user;
    }
}
