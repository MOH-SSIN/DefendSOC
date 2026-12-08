import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";

import FormField from "./common/FormField";
import { useAuth } from "@/hooks/useAuth";
import { ApiError } from "@/lib/api";

import type
{
    LoginCredentials,
    LoginResponse,
} from "../types/auth.types";
import { showToast } from "@/components/ui/toast";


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

    const location = useLocation();
    const [email, setEmail] = useState<string>(location.state?.email ?? "");
    const [password, setPassword] = useState("");

    const [isLoading, setIsLoading] = useState(false);


    const handleSubmit = async (event: FormEvent<HTMLFormElement>) =>
    {
        event.preventDefault();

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
            showToast.error(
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
                maxLength={64}
                required
                showPasswordToggle
                disabled={isLoading}
            />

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

            <div className="flex justify-end">
                <Link
                    to="/forgot-password"
                    state={{ email }}
                    className="text-sm font-medium text-primary hover:underline"
                >
                    Forgot password?
                </Link>
            </div>

        </form>
    );
}

export default LoginForm;