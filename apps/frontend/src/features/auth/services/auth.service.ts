import { apiFetch } from '../../../lib/api';
import type { User } from '../types/auth.types';

export interface LoginCredentials
{
    email: string;
    password: string;
}

export type LoginResponse =
    | {
        message: string;
        user: User;
    }
    | {
        message: string;
        requiresTwoFactor: true;
    };

export async function login(
    credentials : LoginCredentials
) :Promise<LoginResponse>
{
    return apiFetch<LoginResponse>('/api/v1/auth/login',
        {
            method: 'POST',
            body: JSON.stringify(credentials),
        }
    );
}

export async function logout() :Promise<void>
{
    await apiFetch<unknown>('/api/v1/auth/logout',
        {
            method: 'POST',
        }
    );
}

export async function getMe(): Promise<User>
{
    return apiFetch<User>('/api/v1/users/me');
}

/*
    si le login retourne requiresTwoFactor: true,
    l'utilisateur n'est pas encore connecte. apres onchofe hde chi
*/