import { useState } from 'react';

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
    const [success, setSuccess] = useState<string | null>(null);
    
    return (
        <form>
            {/* Email */}
            <div>
                <label htmlFor="email"> Email </label>
                <input
                    id="email"
                    type="email"
                    required
                    maxLength={254}
                    placeholder="Enter your email"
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
                />
            </div>

            <button type="submit">Create account</button>
        </form>
    );
}

export default SignupForm;