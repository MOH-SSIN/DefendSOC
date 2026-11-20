
import { Link } from "react-router-dom";
import { useState } from "react";

import ForgotPasswordForm from "../components/ForgotPasswordForm";
import { forgotPassword } from "../services/auth.service";
import toast from "react-hot-toast";


function ForgotPasswordPage()
{
    const [isLoading, setIsLoading] = useState(false);
    // const [message, setMessage] = useState("");
    // const [error, setError] = useState("");

    const handleForgotPassword = async (email: string) =>
        {
            setIsLoading(true);
            // setMessage("");
            // setError("");

            try
            {
                const response = await forgotPassword(email);
                // setMessage(response.message);
                toast.success(response.message);
            }
            catch(error)
            {
                toast.error(
                    error instanceof Error
                        ? error.message
                        : "Something went wrong. Please try again."
                );
                // setError(
                //     error instanceof Error
                //         ? error.message
                //         : "Something went wrong. Please try again."
                // );
            }
            finally
            {
                setIsLoading(false);
            }
        };

    return (
        <div className="flex flex-col gap-6">
            <div className="text-center">
                <h1 className="text-3xl font-bold text-white">
                    Forgot your password?
                </h1>

                <p className="mt-2 text-sm text-gray-400">
                    Please enter your email address below, 
                    and we will send you a verification code to reset your password
                </p>
            </div>

            <ForgotPasswordForm 
                onSubmit={handleForgotPassword}
                isLoading={isLoading}
                />

            {/* {message && (
                <p className="text-center text-sm text-green-400">
                    {message}
                </p>
            )}

            {error && (
                <p className="text-center text-sm text-red-400">
                    {error}
                </p>
            )} */}

            <p className="text-center text-sm text-gray-400">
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