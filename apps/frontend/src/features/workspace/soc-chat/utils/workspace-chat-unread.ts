import type { AppNotification } from '@/features/global/notifications/types/notification.types';
import { extractSenderUsernameFromNotification } from '@/features/global/notifications/utils/groupNotifications';
import type { WorkspaceChatMember } from '../types/chat.types';

export function getUnreadWorkspaceDmsByMember(
  notifications: readonly AppNotification[],
  workspaceId: string,
  members: readonly WorkspaceChatMember[],
) {
  const membersById = new Map(members.map((member) => [member.id, member]));
  const membersByUsername = new Map(
    members.map((member) => [member.username.trim().toLowerCase(), member]),
  );
  const unreadByMember = new Map<string, AppNotification[]>();

  for (const notification of notifications) {
    if (
      notification.isRead ||
      notification.type !== 'CHAT_MENTION' ||
      notification.workspaceId !== workspaceId
    ) continue;

    const senderId = notification.senderId ?? notification.sender?.id;
    const username = senderId ? undefined : extractSenderUsernameFromNotification(notification);
    const sender = senderId
      ? membersById.get(senderId)
      : membersByUsername.get(username?.trim().toLowerCase() ?? '');
    if (!sender) continue;

    const unread = unreadByMember.get(sender.id);
    if (unread) unread.push(notification);
    else unreadByMember.set(sender.id, [notification]);
  }

  return unreadByMember;
}
