import { useAuth } from "@/hooks/useAuth";

import AccountCard from "../components/accountCard";

// import ProfileSection from "../components/ProfileSection";

function AccountPage()
{
    const { user, isLoading } = useAuth();

    if (isLoading)
	{
		return (
            <div className="flex min-h-[50vh] items-center justify-center text-gray-400">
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
        <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-8 px-4 py-8">

            {/* Account Header */}
            <div className="flex flex-col gap-2">
                <p className="text-sm text-gray-400">
                    Account
                </p>

                <h1 className="text-3xl font-bold text-white">
                    Account
                </h1>

                <p className="text-sm text-gray-400">
                    Manage your profile, password and email.
                </p>

                <p className="text-sm text-gray-500">
                    {user.email} · Member since {memberSince}
                </p>
            </div>

            {/* Account Sections */}
            <div className="flex flex-col gap-6">

                <AccountCard title="Profile">
                    <p className="text-sm text-gray-400">
						Update how you appear to your teammates.
                    </p>

					{/* <ProfileSection /> */}
					
                </AccountCard>

                <AccountCard title="Change password">
                    <p className="text-sm text-gray-400">
                        Use a long, unique password that you don’t use anywhere else.
                    </p>
                </AccountCard>

				<AccountCard title="Change email">
					<div className="flex flex-wrap items-center gap-2">
						<span className="text-sm text-gray-400">
							Your current email
						</span>

						<span className="text-sm font-semibold text-white">
							{user.email} .
						</span>

						<span className="text-sm text-gray-400">
							Confirm your password to change it.
						</span>
					</div>
				</AccountCard>

            </div>
        </div>
    );
}

export default AccountPage;