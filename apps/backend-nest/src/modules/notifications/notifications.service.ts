import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma, NotificationType } from 'database-nest';
import { PrismaService } from '../../prisma/prisma.service.js';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { WS_EVENTS } from '../../common/constants/events.constant.js';

type CreateNotificationInput = {
    userId: string;
    workspaceId?: string | null;
    invitationId?: string | null;
    type: NotificationType;
    title: string;
    message: string;
};

@Injectable()
export class NotificationsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly eventEmitter: EventEmitter2
    ) { }

    // ==================== GET UNREAD NOTIFICATIONS =================
    async getUnreadNotifications(userId: string) {
        return this.prisma.notification.findMany({
            where: { userId: userId, isRead: false },
            orderBy: { createdAt: 'desc' },
        });
    }

    // =================== MARK NOTIFICATION AS READ =================
    async markAsRead(userId: string, notificationId: string) {
        if (!userId || !notificationId) {
            throw new BadRequestException('User ID and Notification ID are required.');
        }
        const notification = await this.prisma.notification.findUnique({
            where: { id: notificationId },
        });

        if (!notification || notification.userId !== userId) {
            throw new BadRequestException('Notification not found or does not belong to the user.');
        }
        return this.prisma.notification.update({
            where: { id: notificationId },
            data: { isRead: true },
        });
    }

    // ================== HANDLE NOTIFICATION PERSISTENCE =================
    @OnEvent(WS_EVENTS.NOTIFICATION_DISPATCH)
    async handleNotificationPersistence(payload: {
        targetUserId: string;
        notification: { type: NotificationType; title: string; message: string; workspaceId?: string; channelId?: string };
    }) {
        // 1. Save to PostgreSQL first so we get the real UUID `id` and `createdAt`
        const savedNotification = await this.prisma.notification.create({
            data: {
                userId: payload.targetUserId,
                type: payload.notification.type,
                title: payload.notification.title,
                message: payload.notification.message,
                workspaceId: payload.notification.workspaceId || null,
                isRead: false,
            },
        });

        console.log(`💾 Offline Fallback: Notification [${savedNotification.id}] persisted to DB for user [${payload.targetUserId}]`);

        // 2. Now forward the COMPLETE database record (with id) to the WebSocket Gateway
        this.eventEmitter.emit(WS_EVENTS.NEW_NOTIFICATION, {
            targetUserId: payload.targetUserId,
            notification: {
                ...savedNotification,
                channelId: payload.notification.channelId, // preserve extra metadata for UI routing
            },
        });
    }

    // ================= CREATE NOTIFICATION =================ikram
    async createNotification(
        data: CreateNotificationInput,
        tx?: Prisma.TransactionClient,
    ) {
        const db = tx ?? this.prisma;

        return db.notification.create({
            data: {
                userId: data.userId,
                workspaceId: data.workspaceId ?? null,
                invitationId: data.invitationId ?? null,
                type: data.type,
                title: data.title,
                message: data.message,
            },
        });
    }
}
