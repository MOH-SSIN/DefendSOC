import { Injectable } from '@nestjs/common';
import { generateSecret, generateURI } from 'otplib';
import * as QRCode from 'qrcode';
import { verify } from 'otplib';

@Injectable()
export class TwoFactorService {
    //HNA KANE Generate temporary TOTP secret
    generateTempSecret(): string
    {
        return generateSecret();
    }

    //Prepare the URI that the authenticator app understands
    generateOtpAuthUrl(email: string, secret: string): string
    {
        return generateURI(
            {
                issuer: 'DefendSOC',
                label: email,
                secret,
            });
    }

    //Convert the URI into LWA7DE QR code image
    async generateQrCode(otpauthUrl: string): Promise<string>
    {
        return QRCode.toDataURL(otpauthUrl);
    }
    
}
