export interface OAuthProfile
{
    provider: 'google';
    providerId: string;
    email: string;
    emailVerified: boolean;
    name: string | null;
    avatarUrl: string | null;
}
