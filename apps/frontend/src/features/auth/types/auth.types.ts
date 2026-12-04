
//User type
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

//Signup type
export interface SignupCredentials
{
    username: string;
    email :string;
    password: string;
}

export interface SignupResponse
{
    message: string;
}

//login type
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

//verify-email
export interface VerifyEmailCredentials
{
  email: string;
  code: string;
}

export interface VerifyEmailResponse
{
  message: string;
}

//forgotPassword
export interface ForgotPasswordResponse
{
    message: string;
}

//resetPassword
export interface ResetPasswordCredentials 
{
    email: string;
    code: string;
    newPassword: string;
}

export interface ResetPasswordResponse
{
    message: string;
}

// Verify Login 2FA
export interface VerifyLogin2faCredentials
{
    code: string;
}

export interface VerifyLogin2faResponse
{
    message: string;
    user: User;
}

// Enable 2FA Response
export interface EnableTwoFactorResponse
{
    message: string;
    qrCode: string;
}

// Verify 2FA Setup
export interface VerifyTwoFactorSetupCredentials
{
    code: string;
}

// Verify 2FA Setup Response
export interface VerifyTwoFactorSetupResponse
{
    message: string;
    backupCodes: string[];
}

// Disable 2FA
export interface DisableTwoFactorCredentials
{
    code: string;
    password?: string;
}