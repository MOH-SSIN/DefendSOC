
import { Link } from "react-router-dom";

import ForgotPasswordForm from "../components/ForgotPasswordForm";

function ForgotPasswordPage() {

    const handleForgotPassword = async (email: string) => {
        console.log("Email submitted:", email);

        //forgotPassword(email) ici.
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

            <ForgotPasswordForm onSubmit={handleForgotPassword} />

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