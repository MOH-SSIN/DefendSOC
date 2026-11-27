export type NotificationType =
  | 'FRIEND_REQUEST'
  | 'FRIEND_REQUEST_ACCEPTED'
  | 'WORKSPACE_INVITE'
  | 'WORKSPACE_INVITE_RESPONSE'
  | 'SOC_ALERT'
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
  senderId?: string | null;
  referenceId?: string | null;
  invitationId?: string | null;
  createdAt: string;
  sender?: NotificationSender | null;
}