
import { useState } from "react";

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
    const [email, setEmail] = useState("");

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
        </form>
    );
}

export default ForgotPasswordForm;