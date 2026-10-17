import { Injectable, CanActivate, ExecutionContext } from "@nestjs/common";

@Injectable()
export class MockAuthGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
        const request = context.switchToHttp().getRequest();

        request.user = {
            userId: '11111111-1111-1111-1111-111111111111',
            email: 'test@defendsoc.local',
            username: 'testuser',
        }
        return true;
    }
}
