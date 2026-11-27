import { useAuth } from "@/hooks/useAuth";

import AccountCard from "../components/accountCard";
import ProfileSection from "../components/profile-section/ProfileSection";

import ChangePasswordSection from "../components/password-section/ChangePasswordSection";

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

    if (!user) return null;

    const memberSince = new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
    }).format(new Date(user.createdAt));

    return (
        <div className="mx-auto flex w-full max-w-[1040px] flex-col px-4 py-8">

            {/* Account Header */}
            <div className="mb-7 flex flex-col gap-2">
                <p className="text-xs font-medium uppercase tracking-[0.15em] text-[#9aa0c3]">
                    Account
                </p>

                <h1 className="text-3xl font-bold tracking-tight text-[#e9ecff]">
                    Account
                </h1>

                <p className="text-sm text-[#9aa0c3]">
                    Manage your profile, password and email.
                </p>

                <p className="mt-1 text-sm text-[#777fA8]">
                    {user.email} · Member since {memberSince}
                </p>
            </div>

            {/* Account Sections */}
            <div className="flex flex-col gap-[22px]">

                <AccountCard title="Profile">
                    <p className="mb-6 text-sm text-[#9aa0c3]">
                        Update how you appear to your teammates.
                    </p>

                    <ProfileSection />
                </AccountCard>

                <AccountCard title="Change password">
                    <p className="text-sm text-[#9aa0c3]">
                        Use a long, unique password that you don’t use anywhere else.
                    </p>
                    
                    <ChangePasswordSection />
                </AccountCard>

                <AccountCard title="Change email">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm text-[#9aa0c3]">
                            Your current email
                        </span>

                        <span className="text-base font-semibold text-[#e9ecff]">
                            {user.email}
                        </span>

                        <span className="text-sm text-[#9aa0c3]">
                            Confirm your password to change it.
                        </span>
                    </div>
                </AccountCard>

            </div>
        </div>
    );
}

export default AccountPage;