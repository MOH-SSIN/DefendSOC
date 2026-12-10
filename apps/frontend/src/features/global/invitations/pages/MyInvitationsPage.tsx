import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { showToast } from "@/components/ui/toast";

import MyInvitationCard from "../components/MyInvitationCard";
import { getMyPendingInvitations } from "../services/invitation.service";
import type { PendingInvitation } from "../types/invitation.types";

function MyInvitationsPage() {
    const navigate = useNavigate();

    const [invitations, setInvitations] = useState<PendingInvitation[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);

    useEffect(() => {
        let activeRequest: AbortController | undefined;
        const loadInvitations = () => {
            activeRequest?.abort();
            const request = new AbortController();
            activeRequest = request;

            void getMyPendingInvitations(request.signal).then(
                ({ invitations }) => {
                    if (request.signal.aborted) return;
                    setInvitations(invitations);
                    setLoadFailed(false);
                    setIsLoading(false);
                },
                (err) => {
                    if (request.signal.aborted) return;
                    setLoadFailed(true);
                    setIsLoading(false);
                    showToast.error(
                        err instanceof Error ? err.message : "Failed to load invitations.",
                        "my-invitations-load"
                    );
                },
            );
        };
        window.addEventListener("defendsoc:invitations-updated", loadInvitations);
        loadInvitations();
        return () => {
            activeRequest?.abort();
            window.removeEventListener("defendsoc:invitations-updated", loadInvitations);
        };
    }, []);

    const handleResolved = (invitationId: string, action: "accept" | "reject") => {
        setInvitations((prev) => prev.filter((inv) => inv.id !== invitationId));
        window.dispatchEvent(new CustomEvent("defendsoc:invitations-updated"));

        if (action === "accept") {
            showToast.success("Invitation accepted. You joined the workspace.");
            navigate("/workspaces");
        } else {
            showToast.success("Invitation rejected.");
        }
    };

    return (
        <div>
            {/* Page header */}
            <div>
                <div className="flex flex-wrap items-center gap-[14px]">
                    <h1 className="text-[34px] font-bold leading-[1.2] tracking-[-0.02em] text-text">
                        My Invitations
                    </h1>

                    {invitations.length > 0 && (
                        <span className="mt-1 rounded-full border border-warning/35 bg-warning/10 px-3 py-[3px] text-[13px] font-bold text-warning">
                            {invitations.length} pending
                        </span>
                    )}
                </div>

                <p className="mt-1.5 mb-6 text-sm text-text-muted">
                    Workspaces that invited you. Accept to join or reject to decline.
                </p>
            </div>

            {isLoading ? (
                <p className="text-sm text-text-muted">Loading invitations...</p>
            ) : loadFailed ? null : invitations.length === 0 ? (
                <div className="mx-auto max-w-[1040px] rounded-2xl border-2 border-dashed border-[#3a4a8c] px-5 py-[60px] text-center text-text-muted">
                    <h2 className="mb-1 text-lg font-bold text-text">
                        No pending invitations
                    </h2>

                    <p className="text-sm">
                        When someone invites you to a workspace, it will show up here.
                    </p>
                </div>
            ) : (
                <div className="mx-auto grid max-w-[1040px] gap-4">
                    {invitations.map((invitation) => (
                        <MyInvitationCard
                            key={invitation.id}
                            invitation={invitation}
                            onResolved={handleResolved}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

export default MyInvitationsPage;
