
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import FormField from "../components/common/FormField";
import { resetPassword } from "../services/auth.service";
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
				navigate("/login", { replace: true });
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
		</div>
	);
	}

export default ResetPasswordPage;
