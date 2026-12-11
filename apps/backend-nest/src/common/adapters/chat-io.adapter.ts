import type { INestApplicationContext } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Server, ServerOptions } from 'socket.io';
import { WsJwtGuard } from '../guards/ws-jwt.guard.js';
import { isAllowedOrigin } from '../utils/allowed-origins.js';

export class ChatIoAdapter extends IoAdapter {
  constructor(app: INestApplicationContext, private readonly auth: WsJwtGuard) {
    super(app);
  }

  override createIOServer(port: number, options?: ServerOptions): Server {
    const server = super.createIOServer(port, { ...options, allowRequest: this.auth.allowRequest } as ServerOptions);

    // Apply the origin check to every Engine.IO request, including upgrades with an existing SID.
    server.engine.use((request: IncomingMessage, _response: ServerResponse, next: (error?: Error) => void) => {
      const { origin, 'sec-fetch-site': fetchSite } = request.headers;
      const allowed = origin === undefined ? fetchSite !== 'cross-site' : isAllowedOrigin(origin);
      next(allowed ? undefined : new Error('Origin not allowed'));
    });

    return server;
  }
}
