import type { User } from "@/features/auth/types/auth.types";

// Update Profile
export interface UpdateProfileCredentials
{
    username?: string;
    bio?: string;
    avatarUrl?: string;
}

// Change Password
export interface ChangePasswordCredentials
{
    oldPassword: string;
    newPassword: string;
}

// Change Email
export interface ChangeEmailCredentials
{
    currentPassword: string;
    newEmail: string;
}

// Verify Email Change
export interface VerifyEmailChangeCredentials
{
    newEmail: string;
    otpCode: string;
}

// API Responses
export interface AccountMessageResponse
{
    message: string;
}

export type UpdateProfileResponse = User;
