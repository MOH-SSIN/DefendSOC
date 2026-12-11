import { Body, Controller, Delete, Get, Patch, Param, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { NotificationsService } from './notifications.service.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { NotificationIdsDto } from './dto/notification-ids.dto.js';

@UseGuards(JwtAuthGuard, ThrottlerGuard)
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

    @Delete('selected')
    deleteSelected(
        @CurrentUser('userId') userId: string,
        @Body() { ids }: NotificationIdsDto,
    ) {
        return this.notificationsService.deleteNotifications(userId, { ids });
    }

    @Delete('all')
    deleteAll(@CurrentUser('userId') userId: string) {
        return this.notificationsService.deleteNotifications(userId, 'all');
    }

    // =================== MARK NOTIFICATION AS READ =================
    @Patch('read')
    async markSelectedAsRead(
        @CurrentUser('userId') userId: string,
        @Body() { ids }: NotificationIdsDto,
    ) {
        const markedIds = await this.notificationsService.markSelectedAsRead(userId, ids);
        return { success: true, data: markedIds };
    }

    @Patch(':id/read')
    async markAsRead(
        @CurrentUser('userId') userId: string,
        @Param('id') notificationId: string
    ) {
        const updatedNotification = await this.notificationsService.markAsRead(userId, notificationId);
        return { success: true, data: updatedNotification };
    }
}
