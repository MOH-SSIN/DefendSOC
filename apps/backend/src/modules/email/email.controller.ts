
import {
  Body,
  Controller,
  Post,
} from '@nestjs/common';
import { EmailService } from './email.service.js';
import { SendEmailDto } from './dto/send-email.dto.js';

@Controller('email')
export class EmailController {
    constructor(private readonly emailService: EmailService) {}

    @Post('test')
    async sendTestEmail(@Body() dto: SendEmailDto) {
        return this.emailService.sendMessage(dto);
    }
}
