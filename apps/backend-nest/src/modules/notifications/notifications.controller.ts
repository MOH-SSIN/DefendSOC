import { Controller, Get, Patch, Param, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { NotificationsService } from './notifications.service.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';

@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
    constructor(private readonly notificationsService: NotificationsService) { }

    @Get('unread')
    async getUnread(
        @CurrentUser('userId') userId: string
    ) {
        const notifications = await this.notificationsService.getUnreadNotifications(userId);
        return { success: true, data: notifications };
    }

    @Patch(':id/read')
    async markAsRead(
        @CurrentUser('userId') userId: string,
        @Param('id') notificationId: string
    ) {
        await this.notificationsService.markAsRead(userId, notificationId);
        return { success: true, message: 'Notification marked as read.' };
    }
}
