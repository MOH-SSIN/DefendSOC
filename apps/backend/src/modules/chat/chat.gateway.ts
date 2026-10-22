import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import {
  SubscribeMessage,
  MessageBody,
  ConnectedSocket
} from '@nestjs/websockets';
import { Server } from 'socket.io';
import * as wsjwtguard from '../../common/guards/ws-jwt.guard.js';

@WebSocketGateway({
  namespace: '/chat', // All connections must go to ws://localhost:3000/chat
  cors: {
    origin: '*', // We will lock this down to the Vite frontend URL later
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  // THE SESSION DICTIONARY: Maps userId -> Set of socket IDs
  private activeSessions = new Map<string, Set<string>>();

  // STEP 1: Initialization
  afterInit(server: Server) {
    // We hire the bouncer and put him at the door
    server.use(wsjwtguard.createWsJwtMiddleware());
    console.log('🛡️ Chat Gateway initialized and secured.');
  }

  // STEP 2: Connection Lifecycle
  handleConnection(client: wsjwtguard.AuthenticatedSocket) {
    const userId = client.data.userId;

    // If this is the user's first tab, create a new empty Set for them
    const userSessions = this.activeSessions.get(userId) ?? new Set<string>();
    this.activeSessions.set(userId, userSessions);

    // Add this specific tab's socket.id to their Set
    userSessions.add(client.id);

    console.log(`🔌 Client connected: [Socket: ${client.id}] -> [User: ${userId}]`);
    console.log(`📊 Active tabs for ${userId}:`, Array.from(userSessions));

    // TODO later: Emit an "online" status to the user's friends
  }

  // STEP 3: Disconnection Lifecycle
  handleDisconnect(client: wsjwtguard.AuthenticatedSocket) {
    const userId = client.data.userId;
    const userSessions = this.activeSessions.get(userId);

    if (userSessions) {
      // Remove this specific tab's socket.id
      userSessions.delete(client.id);

      // If the Set is empty, the user closed all tabs
      if (userSessions.size === 0) {
        this.activeSessions.delete(userId);
        console.log(`❌ User [${userId}] is now completely OFFLINE.`);
        // TODO later: Emit an "offline" status to the user's friends
      } else {
        console.log(`📉 User [${userId}] closed a tab. Remaining tabs:`, userSessions.size);
      }
    }
  }

  // STEP 4: Joining a Channel (Workspace or DM)
  @SubscribeMessage('join_channel')
  handleJoinChannel(
    @ConnectedSocket() client: wsjwtguard.AuthenticatedSocket,
    @MessageBody() payload: { channelId: string }
  ) {
    if (!payload.channelId) return;

    // 1. Erect the invisible wall: Force the socket to subscribe to this room
    client.join(payload.channelId);
    
    console.log(`🚪 User [${client.data.userId}] joined channel: ${payload.channelId}`);
    
    // 2. Notify others in the room that a user entered
    client.to(payload.channelId).emit('user_joined', { 
      userId: client.data.userId,
      channelId: payload.channelId 
    });
  }

  // STEP 5: Routing a Message to a Specific Channel
  @SubscribeMessage('send_message')
  handleSendMessage(
    @ConnectedSocket() client: wsjwtguard.AuthenticatedSocket,
    @MessageBody() payload: { channelId: string; content: string }
  ) {
    if (!payload.channelId || !payload.content) return;

    console.log(`📩 Message from [${client.data.userId}] to [${payload.channelId}]: ${payload.content}`);

    // 1. Construct the standardized message format
    const messageData = {
      senderId: client.data.userId,
      channelId: payload.channelId,
      content: payload.content,
      timestamp: new Date().toISOString(),
    };

    // 2. Broadcast strictly to the room. 
    // We use this.server.to() instead of client.to() so the send er's OTHER browser tabs also receive the update.
    this.server.to(payload.channelId).emit('new_message', messageData);
    
    // TODO Next Step: We must await a Prisma call here to save this to PostgreSQL before broadcasting.

  }
}