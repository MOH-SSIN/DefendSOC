import { useState } from "react";
import { Link } from "react-router-dom";

import SignupForm from "../components/SignupForm";

export default function SignupPage()
{
    const [verificationInfo, setVerificationInfo] = useState<
        {
            email: string;
            message: string;
        } | null>(null);

    const handleSignupSuccess = (email: string, message: string) =>
        {
            setVerificationInfo({ email, message });
        };

    return (
        <div className="flex flex-col gap-6">
            {verificationInfo ? 
                (
                    // Apres le signup : verification de l'email
                    <div className="flex flex-col gap-4 text-center">
                        <h1 className="text-3xl font-bold text-white">
                            Verify your email
                        </h1>

                        <p className="font-medium text-white">
                            {verificationInfo.message}
                        </p>

                        <p className="text-sm text-gray-300">
                            Verification email sent to {verificationInfo.email}
                        </p>

                        {/* On ajoutera ici le composant OTP */}
                    </div>
                ) :
                (
                    // Avant le signup : formulaire d'inscription
                    <>
                        <div className="text-center">
                            <h1 className="text-3xl font-bold text-white">
                                Create your account
                            </h1>

                            <p className="mt-2 text-sm text-gray-400">
                                Start your free workspace today
                            </p>
                        </div>

                        <SignupForm
                            onSignupSuccess={handleSignupSuccess}
                        />

                        <p className="text-center text-sm text-gray-400">
                            Already have an account?{" "}
                            <Link
                                to="/login"
                                className="font-medium text-blue-500 hover:underline"
                            >
                                Sign in
                            </Link>
                        </p>
                    </>
                )}
        </div>
    );
}