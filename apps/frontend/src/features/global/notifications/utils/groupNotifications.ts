import type { AppNotification } from '../types/notification.types';

export interface GroupedNotification extends AppNotification {
  count: number;
  groupedIds: string[];
}

export function isChatMessageNotification(
  notification: AppNotification,
): boolean {
  const normalizedTitle = (notification.title ?? '').trim().toLowerCase();
  return (
    notification.type === 'CHAT_MENTION' ||
    normalizedTitle.startsWith('new message from ')
  );
}

export function extractSenderUsernameFromNotification(
  notification: AppNotification,
): string | null {
  if (notification.sender?.username) {
    return notification.sender.username.trim().toLowerCase();
  }
  const match = notification.title?.match(
    /^(?:new|direct) message from\s+(.+)$/i,
  );
  return match?.[1]?.trim().toLowerCase() ?? null;
}

export function isNotificationFromFriend(
  notification: AppNotification,
  friend: { id: string; username: string },
): boolean {
  if (!isChatMessageNotification(notification)) return false;

  const senderId = notification.senderId ?? notification.sender?.id;
  if (senderId && friend.id && senderId === friend.id) {
    return true;
  }

  const senderUsername = extractSenderUsernameFromNotification(notification);
  if (senderUsername && friend.username) {
    return senderUsername === friend.username.trim().toLowerCase();
  }

  return false;
}

function getMessageGroupKey(notification: AppNotification): string | null {
  if (!isChatMessageNotification(notification)) return null;

  // Prefer normalized username/title so DB-hydrated rows and live Socket.IO
  // payloads from the same friend always merge into one single row.
  const senderUsername = extractSenderUsernameFromNotification(notification);
  if (senderUsername) {
    return `dm-user:${senderUsername}`;
  }

  const senderId = notification.senderId ?? notification.sender?.id;
  if (senderId) {
    return `dm-id:${senderId}`;
  }

  const normalizedTitle = (notification.title ?? '').trim().toLowerCase();
  if (normalizedTitle) {
    return `dm-title:${normalizedTitle}`;
  }

  return null;
}

export function groupNotifications(
  notifications: AppNotification[],
): GroupedNotification[] {
  const result: GroupedNotification[] = [];
  const groupIndexByKey = new Map<string, number>();

  for (const item of notifications) {
    const key = getMessageGroupKey(item);

    if (!key) {
      result.push({
        ...item,
        count: 1,
        groupedIds: [item.id],
      });
      continue;
    }

    const existingIndex = groupIndexByKey.get(key);
    if (existingIndex === undefined) {
      groupIndexByKey.set(key, result.length);
      result.push({
        ...item,
        count: 1,
        groupedIds: [item.id],
      });
    } else {
      const existing = result[existingIndex];
      const isItemNewer =
        new Date(item.createdAt).getTime() >=
        new Date(existing.createdAt).getTime();

      const latest = isItemNewer ? item : existing;

      result[existingIndex] = {
        ...latest,
        count: existing.count + 1,
        groupedIds: [...existing.groupedIds, item.id],
      };
    }
  }

  return result;
}
