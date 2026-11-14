// import PlaceholderPage from '@/components/ui/PlaceholderPage';

// function LoginPage() {
//   return <PlaceholderPage title="Login" />;
// }

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

function LoginPage()
{
	const { login } = useAuth();
	const navigate = useNavigate();
	
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [isLoading, setIsLoading] = useState(false);

	const handleLogin = async (e: React.FormEvent<HTMLFormElement>) =>
    {
		e.preventDefault();
		setError("");
		setIsLoading(true);
		
		try {
		const result = await login({ email, password });
		
		if ("user" in result) {
			navigate("/workspaces");
		} else {
			setError("Two-factor authentication is required.");
		}
		} catch (err) {
		setError(
			err instanceof Error ? err.message : "Login failed."
		);
		} finally {
		setIsLoading(false);
		}
	};

	return (
		<main className="min-h-screen flex items-center justify-center">
		<form
			onSubmit={handleLogin}
			className="flex flex-col gap-4 w-80"
			>
			<input
			type="email"
			placeholder="Email"
			value={email}
			onChange={(e) => setEmail(e.target.value)}
			required
			className="border p-2"
			/>

			<input
			type="password"
			placeholder="Password"
			value={password}
			onChange={(e) => setPassword(e.target.value)}
			required
			className="border p-2"
			/>

			{error && <p>{error}</p>}

			<button type="submit" disabled={isLoading}>
			{isLoading ? "Loading..." : "Login"}
			</button>
		</form>
		</main>
	);
}

export default LoginPage;
