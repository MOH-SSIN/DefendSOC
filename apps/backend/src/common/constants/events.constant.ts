export const WS_EVENTS = {
  // 1. Client -> Server (Events emitted by React / Postman)
  JOIN_CHANNEL: 'join_channel',
  SEND_MESSAGE: 'send_message',
  LEAVE_CHANNEL: 'leave_channel',
  JOIN_DM: 'join_dm',
  TYPING_START: 'typing_start',
  TYPING_STOP: 'typing.stop',

} as const;