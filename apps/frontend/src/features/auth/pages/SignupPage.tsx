
import { useState } from "react";
import { Link } from "react-router-dom";

import SignupForm from "../components/SignupForm";
import VerificationModal from "../components/verification/VerificationModal";

import {
    verifyEmail,
    resendOTP,
} from "../services/auth.service";

import GoogleAuthButton from "../components/GoogleAuthButton";

export default function SignupPage()
{
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [email, setEmail] = useState("");
    const [isVerified, setIsVerified] = useState(false);

    // Apres la création syl compte
    const handleSignupSuccess = (userEmail: string) => {
        setEmail(userEmail);
        setIsModalOpen(true);
    };

    // otp vrf
    const handleVerify = async (code: string) => {
        await verifyEmail({
        email,
        code,
        });

        setIsModalOpen(false);
        setIsVerified(true);
    };

    // Renvoyer le code OTP
    const handleResend = async () => {
        await resendOTP(email);
    };

    return (
        <div className="flex flex-col gap-6">
            {isVerified ? (
                <div className="flex flex-col items-center gap-4 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-success/10 text-3xl text-success">
                        ✓
                    </div>

                    <h1 className="text-3xl font-bold text-text">
                        Email verified!
                    </h1>

                    <p className="text-sm text-text-muted">
                        Your account has been successfully verified.
                        You can now log in.
                    </p>

                    <Link
                        to="/login"
                        className="w-full rounded-lg bg-primary px-4 py-3 text-center font-semibold text-text hover:bg-primary-hover"
                    >
                        Go to Login
                    </Link>
                </div>
            ) : (
            <>
                <div className="text-center">
                    <h1 className="text-3xl font-bold text-text">
                    Create your account
                    </h1>

                    <p className="mt-2 text-sm text-text-muted">
                    Start your free workspace today
                    </p>
                </div>
                
                <GoogleAuthButton />

                <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-border" />
                    <span className="text-sm text-text-muted">OR</span>
                    <div className="h-px flex-1 bg-border" />
                </div>

                <SignupForm onSignupSuccess={handleSignupSuccess} />

                <p className="text-center text-xs text-text-muted">
                    By creating an account you agree to our{" "}
                    <Link
                        to="/terms"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                    >
                        Terms of Service
                    </Link>{" "}
                    and{" "}
                    <Link
                        to="/privacy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                    >
                        Privacy Policy
                    </Link>
                    .
                </p>

                <p className="text-center text-sm text-text-muted">
                    Already have an account?{" "}
                    <Link
                    to="/login"
                    className="font-medium text-primary hover:underline"
                    >
                    Sign in
                    </Link>
                </p>
                </>)}

                <VerificationModal
                    isOpen={isModalOpen}
                    email={email}
                    onClose={() => setIsModalOpen(false)}
                    onVerify={handleVerify}
                    onResend={handleResend}
                />
        </div>
    );
}
