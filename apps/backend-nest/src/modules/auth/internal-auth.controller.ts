import { 
  Controller, 
  Post, 
  Body, 
  HttpCode, 
  HttpStatus, 
  UnauthorizedException, 
  ForbiddenException 
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ValidateWorkspaceDto } from './dto/validate-workspace.dto.js';
// import { WorkspaceMembersService } from '../workspace-members/workspace-members.service.js';

@Controller('internal')
export class InternalAuthController
{
    constructor (
        private readonly jwtService: JwtService,
        // private readonly workspaceMembersService : WorkspaceMembersService
    ){}

    @Post('validate')
    @HttpCode(HttpStatus.OK)
    async validateTokenAndWorkspace(@Body() body: ValidateWorkspaceDto)
    {
        try
        {
            const payload = await this.jwtService.verifyAsync(body.access_token);

            const userId = payload.sub;

            // const membership = await this.workspaceMembersService.checkMembership(userId, body.workspace_slug);
            const membership = await this.mockCheckWorkspaceMembership(userId, body.workspace_slug);

            if (!membership || !membership.isMember)
                throw new ForbiddenException("Not a workspace member");//403

            return {// 200
                status : "valide",
                userId : userId,
                role : membership.role,
                authToken : membership.workspaceAuthToken
            }
        }
        catch(error)
        {
            if (error instanceof ForbiddenException)
                throw error;

            throw new UnauthorizedException("Invalid access token");//401
        }
    }

    private async mockCheckWorkspaceMembership(userId: string, slug: string)
    {
        return {
            isMember: true,
            role: 'ANALYSTE', // 'OWNER', 'ADMIN', 'ANALYSTE'
            workspaceAuthToken: 'MjsYhb4a1mwk87',
        };
    }
}
