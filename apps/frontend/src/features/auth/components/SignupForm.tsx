import { useState } from "react";
import type { FormEvent } from "react";

import FormField from "./common/FormField";
import { signup } from "../services/auth.service";

interface SignupFormProps
{
    onSignupSuccess: (email: string, message: string) => void;
}


function SignupForm({ onSignupSuccess } : SignupFormProps)
{
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) =>
        {
            event.preventDefault();
            setError("");

            if (password !== confirmPassword)
            {
                setError("Passwords do not match");
                return ;
            }

            setIsLoading(true);

            try
            {
                const normalizedEmail = email.trim().toLowerCase();
                // Appel du backend via auth.service.ts
                const response = await signup(
                    {
                        username: username.trim(),
                        email: normalizedEmail,
                        password,
                    }
                );

                //Informer SignupPage que le compte bli cree
                onSignupSuccess(normalizedEmail, response.message);
            }
            catch(error)
            {
                setError(
                    error instanceof Error
                    ? error.message 
                    : "Something went wrong. Please try again !"
                )
            }
            finally
            {
                setIsLoading(false);
            }
        };
    
    return (
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                
                <FormField
                    label="User name"
                    name="username"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    placeholder="Choose a username"
                    autoComplete="username"
                    required
                    minLength={3}
                    maxLength={20}
                    disabled={isLoading}
                />


                <FormField
                    label="Email"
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
                    placeholder="Create a password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    maxLength={64}
                    showPasswordToggle
                    disabled={isLoading}
                />

                <FormField
                    label="Confirm password"
                    name="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Confirm your password"
                    autoComplete="new-password"
                    required
                    showPasswordToggle
                    disabled={isLoading}
                />

                {
                    error && (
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
                    {isLoading ? "Creating account..." : "Create account"}
                </button>

            </form>
    );
}

export default SignupForm;