import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class InternalSecretGuard implements CanActivate
{
    private readonly secret: string;

    constructor(configService: ConfigService)
    {
        this.secret = configService.getOrThrow<string>('INTERNAL_WEBHOOK_SECRET');

        if (!this.secret)
            throw new Error('INTERNAL_WEBHOOK_SECRET must not be empty');
    }

    canActivate(context: ExecutionContext): boolean
    {
        const request = context.switchToHttp().getRequest();
        const authorization = request.headers['authorization'];

        if (authorization !== `Bearer ${this.secret}`)
            throw new UnauthorizedException('Invalid internal secret');

        return true;
    }
}
