export const WS_EVENTS = {
  // 1. Client -> Server (Events emitted by React / Postman)
  JOIN_CHANNEL: 'join_channel',
  LEAVE_CHANNEL: 'leave_channel',
  JOIN_DM: 'join_dm',
  SEND_MESSAGE: 'send_message',
  TYPING_START: 'typing_start',
  TYPING_STOP: 'typing.stop',

  // 2. Server -> Client (Events broadcasted by NestJS Gateway)
  NEW_MESSAGE: 'new_message',
  TYPING_INDICATOR: 'typing_indicator',
  CHANNEL_JOINED: 'channel_joined',
  ERROR: 'ws_error',

  // 3. Real-Time Notifications & Live SOC Telemetry Feed
  NOTIFICATION_NEW: 'notification.new',
  ALERT_NEW: 'alert.new',
  INCIDENT_UPDATE: 'incident.update',
} as const;