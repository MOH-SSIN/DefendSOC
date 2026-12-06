import { 
  Controller, 
  Post, 
  Body, 
  HttpCode, 
  HttpStatus, 
  UnauthorizedException,
  ForbiddenException,
  UseGuards
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ValidateWorkspaceDto } from './dto/validate-workspace.dto.js';
import { WorkspaceMembersService } from '../workspace-members/workspace-members.service.js';
import { InternalSecretGuard } from '../../common/guards/internal-secret.guard.js';
import { UsersService } from '../users/users.service.js';

@Controller('internal')
@UseGuards(InternalSecretGuard)
export class InternalAuthController
{
    constructor (
        private readonly jwtService: JwtService,
        private readonly workspaceMembersService : WorkspaceMembersService,
        private readonly usersService : UsersService
    ){}

    @Post('validate')
    @HttpCode(HttpStatus.OK)
    async validateTokenAndWorkspace(@Body() body: ValidateWorkspaceDto)
    {
        try
        {
            const payload = await this.jwtService.verifyAsync(body.access_token);

            if (payload.purpose === '2fa')
                throw new UnauthorizedException("Invalid access token");

            if (await this.usersService.isTokenRevoked(payload.jti))
                throw new UnauthorizedException("Invalid access token");

            const userId = payload.sub;

            const membership = await this.workspaceMembersService.checkMembership(userId, body.workspace_slug);

            if (!membership || !membership.isMember)
                throw new ForbiddenException({ message: "Not a workspace member", code: "WORKSPACE_ACCESS_REVOKED" });

            return {// 200
                status : "valide",
                role : membership.role,
                authToken : membership.workspaceAuthToken,
                userId,
            }
        }
        catch(error)
        {
            if (error instanceof ForbiddenException)
                throw error;//403

            throw new UnauthorizedException("Invalid access token");//401
        }
    }
}
