import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const PREFIX = 'v1:';

function getKey(): Buffer
{
    const hex = process.env.TWO_FACTOR_ENCRYPTION_KEY ?? '';

    if (!/^[0-9a-fA-F]{64}$/.test(hex))
        throw new Error('TWO_FACTOR_ENCRYPTION_KEY must be 64 hex characters');

    return Buffer.from(hex, 'hex');
}

export function encryptSecret(plainText: string): string
{
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', getKey(), iv);
    const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();

    return PREFIX + [iv, tag, encrypted].map((part) => part.toString('base64')).join(':');
}

export function decryptSecret(stored: string): string
{
    if (!stored.startsWith(PREFIX))
        return stored;

    const [iv, tag, encrypted] = stored
        .slice(PREFIX.length)
        .split(':')
        .map((part) => Buffer.from(part, 'base64'));

    const decipher = createDecipheriv('aes-256-gcm', getKey(), iv, { authTagLength: 16 });
    decipher.setAuthTag(tag);

    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
}
