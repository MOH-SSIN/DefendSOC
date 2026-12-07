
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

interface ForgotPasswordFormProps
{
    onSubmit: (email: string) => void;
    isLoading: boolean;
}

function ForgotPasswordForm(
    {
        onSubmit,
        isLoading
    } : ForgotPasswordFormProps)
{
    const location = useLocation();
    const [email, setEmail] = useState<string>(location.state?.email ?? "");

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) =>
        {
            e.preventDefault();

            const normalizedEmail = email.trim().toLowerCase();

            if (!normalizedEmail) {
                return;
            }

            onSubmit(normalizedEmail);
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
                <label htmlFor="email" className="text-sm font-medium text-text">
                    Email address
                </label>

                <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                    maxLength={254}
                    className="w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-3 text-text outline-none focus:border-blue-500"
                />
            </div>

            <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-lg bg-primary px-4 py-3 font-semibold text-text hover:bg-primary-hover"
            >
                {isLoading ? "Sending..." : "Continue"}
            </button>

            <p className="mt-2 text-center text-sm text-text-muted">
                Remember your password?{" "}
                <Link
                    to="/login"
                    state={{ email }}
                    className="font-medium text-primary hover:underline"
                >
                    Back to Login
                </Link>
            </p>
        </form>
    );
}

export default ForgotPasswordForm;