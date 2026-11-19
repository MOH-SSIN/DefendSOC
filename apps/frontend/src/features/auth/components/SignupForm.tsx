import { useState } from 'react';
import { signup } from '../services/auth.service';

interface SignupFormProps
{
    onSignupSuccess: (email: string, message: string) => void;
}

function SignupForm({ onSignupSuccess }: SignupFormProps)
{
    // Form fields
    const [email, setEmail] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    // Request states
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Handle signup
    const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);

        // Check passwords
        if (password !== confirmPassword)
        {
            setError('Passwords do not match');
            return ;
        }

        try
        {
            setIsLoading(true);
            const response = await signup({
                username: username.trim(),
                email: email.trim().toLowerCase(),
                password,
            });

            onSignupSuccess(email.trim().toLowerCase(), response.message);
        }
        catch (error)
        {
            setError(
                error instanceof Error
                    ? error.message
                    : 'Something went wrong. Please try again'
            );
        }finally
        {
            setIsLoading(false);
        }
    };

    // Classe reutilisable pour tous les inputs
    const inputStyle =
        'w-full rounded-lg border border-gray-700 bg-gray-900 p-3 text-white placeholder-gray-400 outline-none focus:border-blue-500';

    return (
        <form onSubmit={handleSignup} className="flex w-full flex-col gap-4">
            {/* Email */}
            <div className="flex flex-col gap-1.5">
                <label htmlFor="email" className="text-sm font-medium text-gray-300">
                    Email
                </label>
                <input
                    id="email"
                    type="email"
                    required
                    maxLength={254}
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputStyle}
                />
            </div>

            {/* Username */}
            <div className="flex flex-col gap-1.5">
                <label htmlFor="username" className="text-sm font-medium text-gray-300">
                    Username
                </label>
                <input
                    id="username"
                    type="text"
                    required
                    minLength={3}
                    maxLength={20}
                    pattern="[a-zA-Z0-9_-]+"
                    placeholder="Enter your username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className={inputStyle}
                />
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5">
                <label htmlFor="password" className="text-sm font-medium text-gray-300">
                    Password
                </label>
                <input
                    id="password"
                    type="password"
                    required
                    minLength={8}
                    maxLength={64}
                    pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[\d\W]).+"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputStyle}
                />
            </div>
            {/* Confirm Password */}
            <div className="flex flex-col gap-1.5">
                <label
                    htmlFor="confirmPassword"
                    className="text-sm font-medium text-gray-300"
                >
                    Confirm Password
                </label>
                <input
                    id="confirmPassword"
                    type="password"
                    required
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={inputStyle}
                />
            </div>

            {error && <p className="text-sm text-red-400">{error}</p>}

            <button
                type="submit"
                disabled={isLoading}
                className="mt-2 w-full rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
            >
                {isLoading ? 'Creating account...' : 'Create account'}
            </button>
        </form>
    );
}

export default SignupForm;