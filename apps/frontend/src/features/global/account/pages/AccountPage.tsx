import { useAuth } from "@/hooks/useAuth";
import { Link } from "react-router-dom";

import AccountCard from "../components/accountCard";
import ProfileSection from "../components/profile-section/ProfileSection";

import ChangePasswordSection from "../components/password-section/ChangePasswordSection";

import ChangeEmailSection from "../components/email-section/ChangeEmailSection";

function AccountPage()
{
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center text-text-muted">
                Loading account...
            </div>
        );
    }

    if (!user)
        return null;

    return (
        <div>

            {/* Account Header */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="mb-1.5 mt-1 text-[34px] font-bold leading-tight tracking-tight text-text">
                    My account
                </h1>
                <Link to="/profile" className="rounded text-sm font-medium text-primary-text hover:underline focus-visible:outline-2 focus-visible:outline-primary">
                    View my profile
                </Link>
            </div>
            <p className="mb-6 text-text-muted">
                Manage your profile, password and email.
            </p>

            {/* Account Sections */}
            <div className="flex flex-col gap-[22px]">

                <AccountCard title="Profile">
                    <p className="mb-6 text-sm text-text-muted">
                        Update how you appear to your teammates.
                    </p>

                    <ProfileSection />
                </AccountCard>

                <AccountCard title="Change password">
                    <p className="mb-6 text-sm text-text-muted">
                        Use a long, unique password that you don’t use anywhere else.
                    </p>
                    
                    <ChangePasswordSection />
                </AccountCard>

                <AccountCard title="Change email">
                    <p className="mb-6 text-sm text-text-muted">
                        Your current email{" "}
                        <span className="font-semibold text-text">
                            {user.email}
                        </span>
                        . Confirm your password to change it.
                    </p>
                    
                    <ChangeEmailSection />
                </AccountCard>

            </div>
        </div>
    );
}

export default AccountPage;
