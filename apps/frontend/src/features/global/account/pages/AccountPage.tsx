import { useAuth } from "@/hooks/useAuth";

import AccountCard from "../components/accountCard";
import ProfileSection from "../components/profile-section/ProfileSection";

import ChangePasswordSection from "../components/password-section/ChangePasswordSection";

import ChangeEmailSection from "../components/email-section/ChangeEmailSection";

function AccountPage()
{
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center text-[#9aa0c3]">
                Loading account...
            </div>
        );
    }

    if (!user)
        return null;

    return (
        <div>

            {/* Account Header */}
            <p className="text-[13px] text-text-faint">Account</p>
            <h1 className="mb-1.5 mt-1 text-[34px] font-bold leading-tight tracking-tight text-text">
                My account
            </h1>
            <p className="mb-6 text-text-muted">
                Manage your profile, password and email.
            </p>

            {/* Account Sections */}
            <div className="flex flex-col gap-[22px]">

                <AccountCard title="Profile">
                    <p className="mb-6 text-sm text-[#9aa0c3]">
                        Update how you appear to your teammates.
                    </p>

                    <ProfileSection />
                </AccountCard>

                <AccountCard title="Change password">
                    <p className="mb-6 text-sm text-[#9aa0c3]">
                        Use a long, unique password that you don’t use anywhere else.
                    </p>
                    
                    <ChangePasswordSection />
                </AccountCard>

                <AccountCard title="Change email">
                    <p className="mb-6 text-sm text-[#9aa0c3]">
                        Your current email{" "}
                        <span className="font-semibold text-[#e9ecff]">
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