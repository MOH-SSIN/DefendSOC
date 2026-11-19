import { Link, useNavigate } from "react-router-dom";

import LoginForm from "../components/LoginForm";

import type { LoginResponse } from "../types/auth.types";

export default function LoginPage()
{
    const navigate = useNavigate();

    const handleLoginSuccess = (response: LoginResponse) =>
    {
        if ("requiresTwoFactor" in response)
        {
            //hna fin andir inch2alh 2fa
            return;
        }
        navigate("/workspaces");
    };


    return (
        <div className="flex flex-col gap-6">

            <div className="text-center">
                <h1 className="text-3xl font-bold text-white">
                    Welcome back
                </h1>

                <p className="mt-2 text-sm text-gray-400">
                    Please enter your details
                </p>
            </div>

            <LoginForm onLoginSuccess={handleLoginSuccess} />

            <div className="flex justify-end">
                <Link
                    to="/forgot-password"
                    className="text-sm font-medium text-blue-500 hover:underline"
                >
                    Forgot password?
                </Link>
            </div>

            <p className="text-center text-sm text-gray-400">
                Don't have an account?{" "}
                <Link
                    to="/signup"
                    className="font-medium text-blue-500 hover:underline"
                >
                    Sign up
                </Link>
            </p>

        </div>
    );
}