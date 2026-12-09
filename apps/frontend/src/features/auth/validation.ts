// Same rules as the backend DTOs (signup, reset password, change password, profile)
export function getUsernameError(username: string): string | null
{
    if (username.length < 3 || username.length > 20)
        return "Username must be between 3 and 20 characters.";

    if (!/^[a-zA-Z0-9_-]+$/.test(username))
        return "Username can only contain letters, numbers, underscores, and hyphens.";

    return null;
}

export function getPasswordError(password: string): string | null
{
    if (password.length < 8 || password.length > 64)
        return "Password must be between 8 and 64 characters.";

    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*[\d\W]).+$/.test(password))
        return "Password must contain at least 1 uppercase letter, 1 lowercase letter, and 1 number or special character.";

    return null;
}
