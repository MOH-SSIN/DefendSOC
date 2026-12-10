export const WS_EVENTS = {
  // Client -> Server
  JOIN_CHANNEL: 'join_channel',
  LEAVE_CHANNEL: 'leave_channel',
  JOIN_DM: 'join_dm',
  SEND_MESSAGE: 'send_message',
  TYPING_START: 'typing_start',
  TYPING_STOP: 'typing_stop',
  CHECK_ONLINE_USERS: 'get_online_users',

  // Server -> Client
  NEW_MESSAGE: 'new_message',
  MESSAGE_SENT: 'message.sent',
  CHANNEL_CREATED: 'channel.created',
  CHANNEL_DELETED: 'channel.deleted',
  CHANNEL_READ: 'channel.read',
  DM_INCOMING: 'dm.incoming',
  TYPING_INDICATOR: 'typing_indicator',
  PRESENCE_UPDATE: 'presence.update',
  ONLINE_USERS_LIST: 'online_users_list',
  NOTIFICATION_NEW: 'notification.new',
  NOTIFICATION_REMOVED: 'notification.removed',
  NOTIFICATION_HISTORY_UPDATED: 'notification.history.updated',
  FRIENDSHIP_CHANGED: 'friendship.changed',
  FRIENDSHIP_REMOVED: 'friendship.removed',
  // ALERT_NEW: 'alert.new',
  ERROR: 'new.error',

  WORKSPACE_MEMBER_UPDATED: 'workspace_member.updated',
  WORKSPACE_INVITATION_UPDATED: 'workspace_invitation.updated',
} as const;

export const INTERNAL_EVENTS = {
  NOTIFICATION_DISPATCH: 'notification.dispatch',
  NOTIFICATION_CREATED: 'notification.created',
  NOTIFICATION_REMOVED: 'notification.removed',
  NOTIFICATION_HISTORY_UPDATED: 'notification.history.updated',
  FRIENDSHIP_CHANGED: 'friendship.changed',
  FRIENDSHIP_REMOVED: 'friendship.removed',
  CHANNEL_CREATED: 'channel.created',
  CHANNEL_DELETED: 'channel.deleted',
  CHANNEL_READ: 'channel.read',
  WORKSPACE_MEMBER_CHANGED: 'workspace-member.changed',
  WORKSPACE_INVITATION_CHANGED: 'workspace-invitation.changed',
} as const;
