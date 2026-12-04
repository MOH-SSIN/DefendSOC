
import { useEffect, useState } from "react";

interface ResendOTPProps
{
	onResend: () => Promise<void>;
	onResendSuccess?: () => void;
	onLimitReached?: () => void;
	disabled?: boolean;
}

export default function ResendOTP(
	{
		onResend,
		onResendSuccess,
		onLimitReached,
		disabled = false,
	}: ResendOTPProps)
{
	const [countdown, setCountdown] = useState(60);
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState("");

	useEffect(() =>
		{
			if (countdown <= 0) return;

			const timer = setTimeout(() =>
				{
					setCountdown((previous) => previous - 1);
				}, 1000);

			return () => clearTimeout(timer);
		}, [countdown]);

	const handleResend = async () =>
		{
			if (countdown > 0 || disabled || isLoading) return;

			setIsLoading(true);
			setError("");

			try
			{
				await onResend();

				setCountdown(60);
				onResendSuccess?.();
			}
			catch (err)
			{
				const message =
					err instanceof Error
					? err.message
					: "Unable to resend the code. Please try again.";

				if (message.includes("Maximum OTP resend limit reached"))
					onLimitReached?.();
				else
					setError(message);
				
			}
			finally
			{
				setIsLoading(false);
			}
		};

return (
		<div className="flex flex-col items-center gap-2 text-center text-sm">
			{countdown > 0 ?
				(
					<p className="text-text-muted">
					Resend code in{" "}
					<span className="font-medium text-text">
						{countdown}s
					</span>
					</p>
				) :
				(
						<button
						type="button"
						onClick={handleResend}
						disabled={disabled || isLoading}
						className="font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
						>
						{isLoading ? "Sending..." : "Resend code"}
						</button>
			)}

			{error && 
				(
					<p role="alert" className="text-danger-text">
					{error}
					</p>
			)}
		</div>
	);
}
