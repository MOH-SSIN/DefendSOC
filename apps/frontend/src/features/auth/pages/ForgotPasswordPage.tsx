
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";

import ForgotPasswordForm from "../components/ForgotPasswordForm";
import { forgotPassword } from "../services/auth.service";
import { showToast } from "@/components/ui/toast";


function ForgotPasswordPage()
{
    const [isLoading, setIsLoading] = useState(false);

    const navigate = useNavigate();

    const handleForgotPassword = async (email: string) =>
        {
            setIsLoading(true);

            try
            {
                const response = await forgotPassword(email);
                showToast.success(response.message);

                navigate("/reset-password",
                    {
                        state: { email },
                    });
            }
            catch(error)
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
                    Forgot your password?
                </h1>

                <p className="mt-2 text-sm text-text-muted">
                    Please enter your email address below, 
                    and we will send you a verification code to reset your password
                </p>
            </div>

            <ForgotPasswordForm 
                onSubmit={handleForgotPassword}
                isLoading={isLoading}
                />

            <p className="text-center text-sm text-text-muted">
                Remember your password?{" "}
                <Link
                    to="/login"
                    className="font-medium text-blue-500 hover:underline"
                >
                    Back to Login
                </Link>
            </p>
        </div>
    );
}

export default ForgotPasswordPage;