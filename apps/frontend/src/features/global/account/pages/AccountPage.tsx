import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { showToast } from "@/components/ui/toast";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

import AccountCard from "../components/accountCard";
import ProfileSection from "../components/profile-section/ProfileSection";

import ChangePasswordSection from "../components/password-section/ChangePasswordSection";

import ChangeEmailSection from "../components/email-section/ChangeEmailSection";
import { deleteAccount } from "../services/account.service";

function AccountPage()
{
    const { user, isLoading, setUser } = useAuth();
    const navigate = useNavigate();
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const handleDeleteAccount = async () => {
        setIsDeleting(true);
        try
        {
            await deleteAccount();
            setUser(null);
            showToast.success("Your account has been deleted.");
            navigate("/login", { replace: true });
        }
        catch
        {
            showToast.error("Could not delete your account. Please try again.");
            setIsDeleting(false);
        }
    };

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
            <h1 className="mb-1.5 mt-1 text-[34px] font-bold leading-tight tracking-tight text-text">
                My account
            </h1>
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

                <AccountCard title="Delete account">
                    <p className="mb-5 text-sm leading-relaxed text-text-muted">
                        Deleting your account permanently removes your profile and related data. Any workspaces you own, including their channels and messages, will also be deleted.
                    </p>
                    <button
                        type="button"
                        onClick={() => setIsDeleteDialogOpen(true)}
                        className="rounded-lg bg-[#ef4444] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#dc2626]"
                    >
                        Delete my account
                    </button>
                </AccountCard>

            </div>

            <ConfirmDialog
                isOpen={isDeleteDialogOpen}
                title="Delete your account?"
                message="This action cannot be undone. Your account, owned workspaces, and related data will be permanently deleted."
                confirmText="Delete account"
                loading={isDeleting}
                onCancel={() => setIsDeleteDialogOpen(false)}
                onConfirm={handleDeleteAccount}
            />
        </div>
    );
}

export default AccountPage;
