import { useCallback, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/hooks/useAuth";
import { useWorkspace } from "@/hooks/useWorkspace";

import InviteMemberButton from "../components/InviteMemberButton";
import InviteMemberModal from "../components/InviteMemberModal";
import InvitationCard from "../components/InvitationCard";

import { showToast } from "@/components/ui/toast"

import {
	searchUsersForInvitation,
	createInvitation,
	getWorkspaceInvitations,
	cancelWorkspaceInvitation,
} from "../services/workspace-invitations.service";

import type { CreateInvitationDto } from "../types/workspace-invitations.types";

function InvitationsPage() {
	const workspace = useWorkspace();
	const { user } = useAuth();

	const currentRole = workspace.members[0].role;
	const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

	const { data, error, isPending: isLoading, isError: loadFailed, refetch } = useQuery({
		queryKey: ["workspace-invitations", user?.id, workspace.id],
		queryFn: () => getWorkspaceInvitations(workspace.id),
		retry: false,
		refetchOnWindowFocus: false,
		refetchOnReconnect: false,
	});
	const { invitations = [], count = 0 } = data ?? {};

	useEffect(() => {
		if (!error) return;
		showToast.error(
			error instanceof Error ? error.message : "Failed to load invitations.",
			"workspace-invitations-load"
		);
	}, [error]);

	useEffect(() => {
		const handleInvitationsUpdated = (event: Event) => {
			const detail = (event as CustomEvent<{ workspaceId?: string }>).detail;
			if (detail?.workspaceId && detail.workspaceId !== workspace.id) return;

			void refetch();
		};

		window.addEventListener(
			"defendsoc:invitations-updated",
			handleInvitationsUpdated
		);
		return () => {
			window.removeEventListener(
				"defendsoc:invitations-updated",
				handleInvitationsUpdated
			);
		};
	}, [refetch, workspace.id]);

	const handleSearchUsers = useCallback(
		(query: string) => {
			return searchUsersForInvitation(workspace.id, query);
		},
		[workspace.id]
	);

	const handleSendInvitation = async (payload: CreateInvitationDto) => {
		await createInvitation(workspace.id, payload);
		showToast.success("Invitation sent successfully.");
		await refetch();
	};

	const handleCancelInvitation = async (invitationId: string) => {
		try {
			await cancelWorkspaceInvitation(workspace.id, invitationId);
			showToast.success("Invitation cancelled successfully.");
			await refetch();
		} catch (error) {
			showToast.error(
				error instanceof Error
					? error.message
					: "Failed to cancel invitation."
			);
		}
	};

	
return (
    <div>
        {/* Page header */}
        <div>
            <div className="flex flex-wrap items-center gap-[14px]">
                <h1 className="text-[34px] font-bold leading-[1.2] tracking-[-0.02em] text-text">
                    Invitations
                </h1>

                {count > 0 && (
                    <span className="mt-1 rounded-full border border-warning/35 bg-warning/10 px-3 py-[3px] text-[13px] font-bold text-warning">
                        {count} pending
                    </span>
                )}
            </div>

            <p className="mt-1.5 text-sm text-text-muted">
                Invitations sent from this workspace that haven’t been answered yet.
            </p>
        </div>

        <div className="mx-auto mb-4 flex max-w-[1040px] justify-end">
            <InviteMemberButton
                onClick={() => setIsInviteModalOpen(true)}
            />
        </div>

        {/* Invitations content */}
        {isLoading ? (
            <p className="text-sm text-text-muted">
                Loading invitations...
            </p>
        ) : loadFailed ? null : invitations.length === 0 ? (
            <div className="mx-auto max-w-[1040px] rounded-2xl border-2 border-dashed border-[#3a4a8c] px-5 py-[60px] text-center text-text-muted">
                <h2 className="mb-1 text-lg font-bold text-text">
                    No pending invitations
                </h2>

                <p className="text-sm">
                    Invitations you send will appear here until they are accepted or cancelled.
                </p>
            </div>
        ) : (
			<div className="mx-auto grid max-w-[1040px] gap-4">
				{invitations.map((invitation) => (
					<InvitationCard
						key={invitation.id}
						invitation={invitation}
						onCancel={handleCancelInvitation}
					/>
				))}
			</div>
        )}

        {/* Invite modal */}
        {currentRole !== "ANALYST" && (
            <InviteMemberModal
                isOpen={isInviteModalOpen}
                workspaceRole={currentRole}
                onClose={() => setIsInviteModalOpen(false)}
                onSearchUsers={handleSearchUsers}
                onSendInvitation={handleSendInvitation}
            />
        )}
    </div>
);
}

export default InvitationsPage;
