import { apiFetch } from '../../../lib/api';
import type { User } from '../types/auth.types';

import type {
    LoginCredentials,
    LoginResponse,
    SignupCredentials,
    SignupResponse,
    VerifyEmailCredentials,
    VerifyEmailResponse,
} from '../types/auth.types';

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
/*
    si le login retourne requiresTwoFactor: true,
    l'utilisateur n'est pas encore connecte. apres onchofe hde chi
*/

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

// Signup
export async function signup(
    credentials : SignupCredentials
): Promise<SignupResponse>
{
    return apiFetch<SignupResponse>('/api/v1/auth/signup',
        {
            method: 'POST',
            body: JSON.stringify(credentials), 
        }
    )
}

//verify-email
export async function verifyEmail(
    credentials: VerifyEmailCredentials
): Promise<VerifyEmailResponse>
{
    return apiFetch<VerifyEmailResponse>('/api/v1/auth/verify-email-otp',
        {
            method: 'POST',
            body: JSON.stringify(credentials),
        }
    );
}

export async function resendOTP(email: string): Promise<{ message: string }> 
{
    return apiFetch<{ message: string }>('/api/v1/auth/resend-otp',
        {
            method: 'POST',
            body: JSON.stringify({ email }),
        });
}
