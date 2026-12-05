import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';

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

  //professional layout
  async sendCodeEmail(to: string, subject: string, intro: string, code: string, minutes: number) {
    const text = [
      'Hello,',
      '',
      intro,
      '',
      `Your code: ${code}`,
      '',
      `This code expires in ${minutes} minutes. Never share it with anyone.`,
      'If you did not request this email, you can safely ignore it.',
      '',
      'Best regards,',
      'The DefendSOC Team',
    ].join('\n');

    return this.sendEmail(to, `DefendSOC - ${subject}`, text);
  }

  async sendEmail(to: string, subject: string, text: string) {
    try {
      const transporter = this.emailTrasport();

      return await transporter.sendMail({
        from: {
          name: 'DefendSOC',
          address: this.configService.getOrThrow<string>('EMAIL_USER'),
        },
        to,
        subject,
        text,
      });
    }
    catch (error)
    {
      throw error;
    }
  }
}
