import { Catch, ArgumentsHost } from '@nestjs/common';
import { BaseWsExceptionFilter } from '@nestjs/websockets';
import { Socket } from 'socket.io';

@Catch()
export class WsAllExceptionsFilter extends BaseWsExceptionFilter {
  catch(exception: any, host: ArgumentsHost) {
    const client = host.switchToWs().getClient<Socket>();
    
    // Extract validation error messages or standard errors
    const errorResponse = exception?.getResponse ? exception.getResponse() : exception;
    const message = errorResponse?.message || exception?.message || 'Internal server error';

    // Force every single error to be emitted on 'new.error'
    client.emit('new.error', {
      status: 'VALIDATION_OR_WS_ERROR',
      message: message,
    });
  }
}