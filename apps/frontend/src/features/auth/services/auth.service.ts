import { apiFetch } from '../../../lib/api';
import type { User } from '../types/auth.types';

import type {
    LoginCredentials,
    LoginResponse,
    SignupCredentials,
    SignupResponse,
    VerifyEmailCredentials,
    VerifyEmailResponse,
    ForgotPasswordResponse,
    ResetPasswordCredentials,
    ResetPasswordResponse,
    VerifyLogin2faCredentials,
    VerifyLogin2faResponse,

    EnableTwoFactorResponse,
    VerifyTwoFactorSetupCredentials,
    DisableTwoFactorCredentials,

    VerifyTwoFactorSetupResponse,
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

//resendOTP
export async function resendOTP(email: string): Promise<{ message: string }> 
{
    return apiFetch<{ message: string }>('/api/v1/auth/resend-otp',
        {
            method: 'POST',
            body: JSON.stringify({ email }),
        });
}

//forgot-password
export async function forgotPassword(
    email: string
): Promise<ForgotPasswordResponse>
{
    return apiFetch<ForgotPasswordResponse>(
        '/api/v1/auth/forgot-password',
        {
            method : 'POST',
            body: JSON.stringify({ email }),
        });
}

//resetPassword
export async function resetPassword(
    credentials: ResetPasswordCredentials
    ): Promise<ResetPasswordResponse>
{
    return apiFetch<ResetPasswordResponse>(
        "/api/v1/auth/reset-password",
        {
            method: "POST",
            body: JSON.stringify(credentials),
        }
    );
}

// Verify Login 2FA
export async function loginWithTwoFactor(
    credentials: VerifyLogin2faCredentials
    ): Promise<VerifyLogin2faResponse> 
{
    return apiFetch<VerifyLogin2faResponse> (
        "/api/v1/auth/2fa/login",
        {
            method: "POST",
            body: JSON.stringify(credentials),
        }
    );
}

// Enable Two-Factor Authentication
export async function enableTwoFactor(): Promise<EnableTwoFactorResponse>
{
    return apiFetch<EnableTwoFactorResponse>(
        "/api/v1/auth/2fa/enable",
        {
            method: "POST",
        }
    );
}

// Verify Two-Factor Setup
export async function verifyTwoFactorSetup(
    credentials: VerifyTwoFactorSetupCredentials
): Promise<VerifyTwoFactorSetupResponse>
{
    return apiFetch<VerifyTwoFactorSetupResponse>(
        "/api/v1/auth/2fa/verify-setup",
        {
            method: "POST",
            body: JSON.stringify(credentials),
        }
    );
}

// Disable Two-Factor Authentication
export async function disableTwoFactor(
    credentials: DisableTwoFactorCredentials
): Promise<{ message: string }>
{
    return apiFetch<{ message: string }>(
        "/api/v1/auth/2fa/disable",
        {
            method: "POST",
            body: JSON.stringify(credentials),
        }
    );
}
