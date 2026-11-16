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
    const handleSignup = async(
        e: React.FormEvent<HTMLFormElement>
    )   => {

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

            onSignupSuccess(
                email.trim().toLowerCase(),
                response.message
            )
        }
        catch (error)
        {
            setError(
                error instanceof Error
                    ? error.message
                    : 'Something went wrong. Please try again'
            );
        }
        finally
        {
            setIsLoading(false);
        }

    }

    return (
        <form onSubmit={handleSignup}>
            {/* Email */}
            <div>
                <label htmlFor="email"> Email </label>
                <input
                    id="email"
                    type="email"
                    required
                    maxLength={254}
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
            </div>
            {/* Username */}
            <div>
                <label htmlFor="username"> Username </label>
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
                />
            </div>

            {/* Password */}
            <div>
                <label htmlFor="password"> Password </label>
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
                />
            </div>
            {/* Confirm Password */}
            <div>
                <label htmlFor="confirmPassword"> Confirm Password </label>
                <input
                    id="confirmPassword"
                    type="password"
                    required
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                />
            </div>

            {error && <p>{error}</p>}

            <button type="submit" disabled={isLoading}>
                {/*HNA N(DRE NDIIRE CHI POP_UP ZWINE AULIEU DE CA OK*/}
                {isLoading ? 'Creating account...' : 'Create account'}
            </button>
        </form>
    );
}

export default SignupForm;