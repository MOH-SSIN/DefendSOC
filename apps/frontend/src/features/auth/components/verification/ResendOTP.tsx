
import { useEffect, useState } from "react";
import { showToast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";

// (2 minutes) comme backend
const RESEND_DELAY_SECONDS = 120;

interface ResendOTPProps
{
	onResend: () => Promise<void>;
	onResendSuccess?: () => void;
	disabled?: boolean;
}

export default function ResendOTP(
	{
		onResend,
		onResendSuccess,
		disabled = false,
	}: ResendOTPProps)
{
	const [countdown, setCountdown] = useState(RESEND_DELAY_SECONDS);
	const [isLoading, setIsLoading] = useState(false);
	const [isLimitReached, setIsLimitReached] = useState(false); // 429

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

			try
			{
				await onResend();

				setCountdown(RESEND_DELAY_SECONDS);
				onResendSuccess?.();
			}
			catch (err)
			{
				if (err instanceof ApiError && err.status === 429)
					setIsLimitReached(true);

				showToast.error(
					err instanceof Error
					? err.message
					: "Unable to resend the code. Please try again."
				);
			}
			finally
			{
				setIsLoading(false);
			}
		};

		if (isLimitReached)
				return (
					<p className="text-center text-sm text-text-muted">
						Resend limit reached. Try again later.
					</p>
				);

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
		</div>
	);
}
