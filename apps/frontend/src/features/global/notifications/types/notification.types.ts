export type NotificationType =
  | 'FRIEND_REQUEST'
  | 'FRIEND_ACCEPTED'
  | 'WORKSPACE_INVITE'
  | 'WORKSPACE_INVITE_RESPONSE'
  | 'SOC_ALERT'
  | 'WORKSPACE_MEMBER_UPDATED'
  | 'WORKSPACE_MEMBER_REMOVED'
  | 'WORKSPACE_CHANNEL_CREATED'
  | 'CHAT_MENTION';

export interface NotificationSender {
  id: string;
  username: string;
  avatarUrl: string | null;
}

export interface AppNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title?: string;
  message: string;
  isRead: boolean;
  link?: string | null;
  workspaceId?: string | null;
  senderId?: string | null;
  referenceId?: string | null;
  invitationId?: string | null;
  createdAt: string;
  sender?: NotificationSender | null;
}
