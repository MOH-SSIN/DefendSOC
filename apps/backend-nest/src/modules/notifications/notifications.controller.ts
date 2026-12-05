import { Controller, Get, Patch, Param, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { NotificationsService } from './notifications.service.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';

@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
    constructor(private readonly notificationsService: NotificationsService) { }

    // ==================== GET UNREAD NOTIFICATIONS =================
    @Get('unread')
    async getUnread(
        @CurrentUser('userId') userId: string
    ) {
        const notifications = await this.notificationsService.getUnreadNotifications(userId);
        return { success: true, data: notifications };
    }

    @Get('all')
    async getAll(
        @CurrentUser('userId') userId: string
    ) {
        const notifications = await this.notificationsService.getAllNotifications(userId);
        return { success: true, data: notifications };
    }

    // =================== MARK NOTIFICATION AS READ =================
    @Patch(':id/read')
    async markAsRead(
        @CurrentUser('userId') userId: string,
        @Param('id') notificationId: string
    ) {
        const updatedNotification = await this.notificationsService.markAsRead(userId, notificationId);
        return { success: true, data: updatedNotification };
    }
}
