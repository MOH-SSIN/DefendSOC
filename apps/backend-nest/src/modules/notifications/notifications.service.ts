import { Injectable } from '@nestjs/common';
import { Prisma, NotificationType } from 'database-nest';
import { PrismaService } from '../../prisma/prisma.service.js';

type CreateNotificationInput = {
    userId: string;
    workspaceId?: string | null;
    type: NotificationType;
    title: string;
    message: string;
};

@Injectable()
export class NotificationsService {
    constructor(private readonly prisma: PrismaService) {}

    async createNotification(
        data: CreateNotificationInput,
        tx?: Prisma.TransactionClient,
    ) {
        const db = tx ?? this.prisma;

        return db.notification.create({
            data: {
                userId: data.userId,
                workspaceId: data.workspaceId ?? null,
                type: data.type,
                title: data.title,
                message: data.message,
            },
        });
    }
}
