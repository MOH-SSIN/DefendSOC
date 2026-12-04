import { useState } from "react";
import type { FormEvent } from "react";

import FormField from "./common/FormField";
import { useAuth } from "@/hooks/useAuth";
import { ApiError } from "@/lib/api";

import type
{
    LoginCredentials,
    LoginResponse,
} from "../types/auth.types";


interface LoginFormProps
{
    onLoginSuccess: (response: LoginResponse) => void;
    onEmailNotVerified: (email: string) => void;
}

function LoginForm(
    {
        onLoginSuccess,
        onEmailNotVerified,

    }: LoginFormProps)
{
    const { login } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);


    const handleSubmit = async (event: FormEvent<HTMLFormElement>) =>
    {
        event.preventDefault();
        setError("");

        setIsLoading(true);

        try
        {
            const credentials: LoginCredentials =
            {
                email: email.trim().toLowerCase(),
                password,
            };
            const response = await login(credentials);
            onLoginSuccess(response);
        }
        catch(error)
        {
            if (
                error instanceof ApiError &&
                error.code === "EMAIL_NOT_VERIFIED"
            )
            {
                onEmailNotVerified(email.trim().toLowerCase());
                return ;
            }
            setError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong. Please try again!"
            );
        }
        finally
        {
            setIsLoading(false);
        }
    };


    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">

            <FormField
                label="Email address"
                name="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your email"
                autoComplete="email"
                required
                maxLength={254}
                disabled={isLoading}
            />

            <FormField
                label="Password"
                name="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                showPasswordToggle
                disabled={isLoading}
            />

            {error && (
                <p
                    role="alert"
                    className="rounded-lg border border-danger/30
                        bg-danger/10 p-3 text-sm text-danger-text"
                >
                    {error}
                </p>
            )}

            <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-lg bg-primary
                    px-4 py-3 font-semibold text-text
                    transition-colors hover:bg-primary-hover
                    disabled:cursor-not-allowed disabled:opacity-50"
            >
                {isLoading ? "Signing in..." : "Sign in"}
            </button>

        </form>
    );
}

export default LoginForm;