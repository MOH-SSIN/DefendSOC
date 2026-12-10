import { Injectable } from '@nestjs/common';
import { generateSecret, generateURI } from 'otplib';
import * as QRCode from 'qrcode';
import { verify } from 'otplib';

@Injectable()
export class TwoFactorService
{
    //generate a new secret for the user
    generateTempSecret(): string
    {
        return generateSecret();
    }

    //generate the otpauth URL for the user
    generateOtpAuthUrl(email: string, secret: string): string
    {
        return generateURI(
            {
                issuer: 'DefendSOC',
                label: email,
                secret,
            });
    }

    //generate the QR code for the user
    async generateQrCode(otpauthUrl: string): Promise<string>
    {
        return QRCode.toDataURL(otpauthUrl);
    }

    async verifyCode(secret: string, code: string): Promise<boolean>
    {
        const result = await verify(
            {
                secret,
                token: code,
            });

        return result.valid;
    }
}
