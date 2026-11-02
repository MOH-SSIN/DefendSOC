import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import { SendEmailDto } from './dto/send-email.dto.js';

@Injectable()
export class EmailService {
  constructor(private readonly configService: ConfigService) {}

  emailTrasport() {
    const transporter = nodemailer.createTransport({
      host: this.configService.getOrThrow<string>('EMAIL_HOST'),
      port: Number(this.configService.getOrThrow<string>('EMAIL_PORT')),
      secure: false,
      auth: {
        user: this.configService.getOrThrow<string>('EMAIL_USER'),
        pass: this.configService.getOrThrow<string>('EMAIL_APP_PASSWORD'),
      },
    });

    return transporter;
  }

  async sendEmail(to: string, subject: string, text: string) {
    try {
      const transporter = this.emailTrasport();

      return await transporter.sendMail({
        from: this.configService.getOrThrow<string>('EMAIL_USER'),
        to,
        subject,
        text,
      });
    }
    catch (error)
    {
      console.error("Impossible d'envoyer l'email", error);
      throw error;
    }
  }

  async sendMessage(dto: SendEmailDto) {
    return await this.sendEmail(dto.to, dto.subject, dto.text);
  }
}
