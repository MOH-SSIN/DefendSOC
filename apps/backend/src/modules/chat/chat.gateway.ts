import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Logger, UsePipes, ValidationPipe } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { WsJwtGuard } from '../../common/guards/ws-jwt.guard.js';
import { WS_EVENTS } from '../../common/constants/events.constant.js';

@WebSocketGateway({
  cors: {
    origin: '*',
    credentials: true,
  },
  namespace: '/ws',
})
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(ChatGateway.name);

  constructor(private readonly wsJwtGuard: WsJwtGuard) {}

  async handleConnection(client: Socket) {
    const user = await this.wsJwtGuard.validateSocketHandshake(client);

    if (!user) {
      this.logger.warn(`⛔ Blocked unauthenticated socket connection: ${client.id}`);
      client.emit(WS_EVENTS.ERROR, { message: 'Unauthorized WebSocket handshake' });
      client.disconnect(true);
      return;
    }

    client.data.user = user;
    const personalRoom = `user_${user.id}`;
    await client.join(personalRoom);

    this.logger.log(
      `🟢 Operator [${user.username}] connected (socket: ${client.id}) -> joined [${personalRoom}]`,
    );
  }

  handleDisconnect(client: Socket) {
    const user = client.data?.user;
    if (user) {
      this.logger.log(`🔴 Operator [${user.username}] disconnected (socket: ${client.id})`);
    } else {
      this.logger.log(`🔴 Unauthenticated socket disconnected (${client.id})`);
    }
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket) {
    return { event: 'pong', user: client.data?.user?.username };
  }
}