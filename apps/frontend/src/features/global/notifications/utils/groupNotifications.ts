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
    return notification.sender.username.trim();
  }
  // Saved acceptance notifications keep the username in the title.
  const titlePattern = notification.type === 'FRIEND_ACCEPTED'
    ? /^friend request accepted by\s+(.+)$/i
    : /^(?:new|direct) message from\s+(.+)$/i;
  const match = notification.title?.trim().match(titlePattern);
  return match?.[1]?.trim() ?? null;
}

export function isNotificationFromFriend(
  notification: AppNotification,
  friend: { id: string; username: string },
): boolean {
  if (notification.workspaceId || !isChatMessageNotification(notification)) return false;

  const senderId = notification.senderId ?? notification.sender?.id;
  if (senderId && friend.id && senderId === friend.id) {
    return true;
  }

  const senderUsername = extractSenderUsernameFromNotification(notification);
  if (senderUsername && friend.username) {
    return senderUsername.toLowerCase() === friend.username.trim().toLowerCase();
  }

  return false;
}

function getMessageGroupKey(notification: AppNotification): string | null {
  if (!isChatMessageNotification(notification)) return null;
  const scope = notification.workspaceId ?? 'global';

  // The username is available in both stored notifications and live payloads.
  const senderUsername = extractSenderUsernameFromNotification(notification);
  if (senderUsername) {
    const usernameKey = notification.workspaceId ? senderUsername : senderUsername.toLowerCase();
    return `dm-user:${scope}:${usernameKey}`;
  }

  const senderId = notification.senderId ?? notification.sender?.id;
  if (senderId) {
    return `dm-id:${scope}:${senderId}`;
  }

  const normalizedTitle = (notification.title ?? '').trim().toLowerCase();
  if (normalizedTitle) {
    return `dm-title:${scope}:${normalizedTitle}`;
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
