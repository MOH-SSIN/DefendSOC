
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import FormField from "../components/common/FormField";
import { resetPassword } from "../services/auth.service";
import { getPasswordError } from "../validation";
import { showToast } from "@/components/ui/toast";

function ResetPasswordPage()
{
	const location = useLocation();
	const navigate = useNavigate();

	const emailFromState = location.state?.email ?? "";

	const [step, setStep] = useState<"otp" | "password">("otp");

	const [email, setEmail] = useState(emailFromState);
	const [code, setCode] = useState("");
	const [newPassword, setNewPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");

	const [isLoading, setIsLoading] = useState(false);

	const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) =>
		{
			e.preventDefault();

			if (step === "otp")
			{
				setStep("password");
				return;
			}

			const passwordError = getPasswordError(newPassword);
			if (passwordError)
			{
				showToast.error(passwordError);
				return;
			}

			if (newPassword !== confirmPassword)
			{
				showToast.error("Passwords do not match.");
				return;
			}

			setIsLoading(true);

			try
			{
				const response = await resetPassword(
				{
						email,
						code,
						newPassword,
				});

				showToast.success(response.message);
				navigate("/login", { replace: true, state: { email } });
			}
			catch (error)
			{
				showToast.error(
					error instanceof Error
						? error.message
						: "Something went wrong. Please try again."
				);
			}
			finally
			{
				setIsLoading(false);
			}
		};

	return (
		<div className="flex flex-col gap-6">
		<div className="text-center">
			<h1 className="text-3xl font-bold text-text">
			{step === "otp" ? "Verify your email" : "Create new password"}
			</h1>

			<p className="mt-2 text-sm text-text-muted">
			{step === "otp"
				? "Enter the verification code sent to your email address."
				: "Enter and confirm your new password."}
			</p>
		</div>

		<form onSubmit={handleSubmit} className="flex flex-col gap-4">
			{step === "otp" ? (
			<>
				<FormField
					label="Email address"
					name="email"
					type="email"
					value={email}
					onChange={(e) => setEmail(e.target.value)}
					placeholder="Enter your email"
					required
					maxLength={254}
				/>

					<FormField
					label="OTP Code"
					name="code"
					type="text"
					value={code}
					onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
					placeholder="Enter 6-digit code"
					maxLength={6}
					inputMode="numeric"
					required
				/>

				<button
					type="submit"
					disabled={code.length !== 6 || !email.trim()}
					className="w-full rounded-lg bg-primary px-4 py-3 font-semibold text-text transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
				>
					Continue
				</button>
			</>
			) : (
			<>
				<FormField
					label="New Password"
					name="newPassword"
					type="password"
					value={newPassword}
					onChange={(e) => setNewPassword(e.target.value)}
					placeholder="Enter your new password"
					minLength={8}
					maxLength={64}
					required
					showPasswordToggle
				/>

				<FormField
					label="Confirm Password"
					name="confirmPassword"
					type="password"
					value={confirmPassword}
					onChange={(e) => setConfirmPassword(e.target.value)}
					placeholder="Confirm your new password"
					minLength={8}
					maxLength={64}
					required
					showPasswordToggle
				/>

				<button
					type="submit"
					disabled={isLoading}
					className="w-full rounded-lg bg-primary px-4 py-3 font-semibold text-text transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
				>
					{isLoading ? "Resetting..." : "Reset Password"}
				</button>
			</>
			)}
		</form>

		{step === "otp" ? (
			<p className="text-center text-sm text-text-muted">
				Wrong email?{" "}
			<Link
				to="/forgot-password"
				state={{ email }}
				className="font-medium text-primary hover:underline"
			>
				Go back
			</Link>
			</p>
		) : (
			<button
				type="button"
				onClick={() => setStep("otp")}
				className="text-center text-sm font-medium text-primary hover:underline"
			>
				Back to verification
			</button>
		)}
		</div>
	);
	}

export default ResetPasswordPage;
