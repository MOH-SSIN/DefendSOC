import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { NotificationType } from 'database-nest';
import { PrismaService } from '../../prisma/prisma.service.js';
import { INTERNAL_EVENTS } from '../../common/constants/events.constant.js';

export interface NotificationDispatchPayload {
  targetUserId: string;
  notification: {
    type: NotificationType;
    title: string;
    message: string;
    workspaceId?: string | null;
    senderId?: string;
    referenceId?: string;
  };
}

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  @OnEvent(INTERNAL_EVENTS.NOTIFICATION_DISPATCH)
  async handleNotificationDispatch(payload: NotificationDispatchPayload) {
    const saved = await this.prisma.notification.create({
      data: {
        userId: payload.targetUserId,
        workspaceId: payload.notification.workspaceId ?? null,
        type: payload.notification.type,
        title: payload.notification.title,
        message: payload.notification.message,
        referenceId: payload.notification.referenceId ?? null,
        isRead: false,
      },
    });

    // Emit AFTER PostgreSQL generates id & createdAt so live UI actions have valid UUIDs
    this.eventEmitter.emit(INTERNAL_EVENTS.NOTIFICATION_CREATED, {
      targetUserId: payload.targetUserId,
      notification: {
        ...saved,
        senderId: payload.notification.senderId,
        referenceId: payload.notification.referenceId,
      },
    });

    return saved;
  }

  async getUnreadNotifications(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId, isRead: false },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async getAllNotifications(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  }

  async deleteNotifications(userId: string, selection: { ids: string[] } | 'all') {
    if (!userId) throw new UnauthorizedException();

    const where = selection === 'all'
      ? { userId }
      : { userId, id: { in: selection.ids } };
    const { count } = await this.prisma.notification.deleteMany({ where });

    if (count > 0) {
      this.eventEmitter.emit(INTERNAL_EVENTS.NOTIFICATION_HISTORY_UPDATED, { targetUserId: userId });
    }
    return { success: true, count };
  }

  async markAsRead(userId: string, notificationId: string) {
    const existing = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });

    if (!existing) {
      throw new NotFoundException('Notification not found');
    }

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    });
  }

  async markSelectedAsRead(userId: string, ids: string[]): Promise<string[]> {
    if (!userId) throw new UnauthorizedException();

    const notifications = await this.prisma.notification.updateManyAndReturn({
      where: { userId, id: { in: ids } },
      data: { isRead: true },
      select: { id: true },
    });
    return notifications.map(({ id }) => id);
  }

  async markAllAsRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
    return { success: true };
  }
}
