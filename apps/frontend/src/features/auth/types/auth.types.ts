
export interface User
{
    id: string;
    email: string;
    username: string;
    avatarUrl: string | null;
    bio: string | null;
    isTwoFactorEnabled: boolean;
    createdAt: string;
    updatedAt: string;
}