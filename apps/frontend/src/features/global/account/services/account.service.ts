import { apiFetch } from "@/lib/api";

import type {
    UpdateProfileCredentials,
    UpdateProfileResponse,
    ChangePasswordCredentials,
    ChangeEmailCredentials,
    VerifyEmailChangeCredentials,
    AccountMessageResponse,
} from "../types/account.types";

// Update Profile
export async function updateProfile(
    credentials: UpdateProfileCredentials
) : Promise<UpdateProfileResponse>
{
    return apiFetch<UpdateProfileResponse> (
        "/api/v1/users/profile",
        {
            method: "PATCH",
            body: JSON.stringify(credentials),
        }
    );
}

// Change Password
export async function changePassword(
    credentials: ChangePasswordCredentials
) : Promise<AccountMessageResponse>
{
    return apiFetch<AccountMessageResponse>(
        "/api/v1/users/password",
        {
            method: "PATCH",
            body: JSON.stringify(credentials),
        }
    );    
}

// Change Email
export async function changeEmail(
    credentials: ChangeEmailCredentials
): Promise<AccountMessageResponse>
{
    return apiFetch<AccountMessageResponse>(
        "/api/v1/users/email",
        {
            method: "PATCH",
            body: JSON.stringify(credentials),
        }
    );
}


// Verify Email Change
export async function verifyEmailChange(
    credentials: VerifyEmailChangeCredentials
): Promise<AccountMessageResponse>
{
    return apiFetch<AccountMessageResponse>(
        "/api/v1/users/email/verify",
        {
            method: "PATCH",
            body: JSON.stringify(credentials),
        }
    );
}

