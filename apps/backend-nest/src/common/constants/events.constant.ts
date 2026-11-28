export const WS_EVENTS = {
  PRESENCE_UPDATE: 'presence.update',
  MESSAGE_SENT: 'message.sent',
  SEND_MESSAGE: 'send_message',
  // MESSAGE_RECEIVED: 'message.received',
  // MESSAGE_READ: 'message.read',
  TYPING_INDICATOR: 'typing_indicator',
  TYPING_START: 'typing.start', // Added for consistency with the TypingIndicatorDto
  TYPING_STOP: 'typing.stop', // Added for consistency with the TypingIndicatorDto

  NOTIFICATION_DISPATCH: 'notification.dispatch',
  NEW_NOTIFICATION: 'new.notification',
  NOTIFICATION_REMOVED: 'remove.notification',
  FRIENDSHIP_REMOVED: 'friendship.removed',

  CHANNEL_DYNAMIC_JOIN: 'channel.dynamic_join',
  NEW_ERROR: 'new.error',


  ONLINE_USERS_LIST: 'online_users_list',
} as const;