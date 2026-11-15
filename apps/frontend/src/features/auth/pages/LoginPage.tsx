
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");
        setIsLoading(true);

        try {
            const result = await login({ email, password });

            if ("user" in result)
			{
                navigate("/workspaces");
            }
			else
			{
                setError("Two-factor authentication is required.");
            }
        }
		catch (err)
		{
            setError(
                err instanceof Error ? err.message : "Login failed."
            );
        }
		finally
		{
            setIsLoading(false);
        }
    };

    return (
        <main className="w-screen min-h-screen flex items-center justify-center bg-gray-950 px-4 text-white">
            <form
                onSubmit={handleLogin}
                className="flex w-full max-w-md flex-col gap-4"
            >
                <h1 className="text-center text-3xl font-bold text-blue-500">
                    Login
                </h1>

                <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full rounded-lg border border-gray-700 bg-gray-900 p-3 text-white placeholder-gray-400 outline-none focus:border-blue-500"
                />

                <input
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full rounded-lg border border-gray-700 bg-gray-900 p-3 text-white placeholder-gray-400 outline-none focus:border-blue-500"
                />

                {error && (
                    <p className="text-sm text-red-400">{error}</p>
                )}

                <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full rounded-lg bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-500 disabled:opacity-50"
                >
                    {isLoading ? "Loading..." : "Login"}
                </button>
            </form>
        </main>
    );
}

export default LoginPage;
