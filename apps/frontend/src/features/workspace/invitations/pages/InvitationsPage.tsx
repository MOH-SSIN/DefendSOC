import { useCallback, useEffect, useState } from "react";

import { useWorkspace } from "@/hooks/useWorkspace";

import InviteMemberButton from "@/features/workspace/members/components/InviteMemberButton";
import InviteMemberModal from "../components/InviteMemberModal";

import {
	searchUsersForInvitation,
	createInvitation,
	getWorkspaceInvitations,
} from "../services/workspace-invitations.service";

import type {
	Invitation,
	CreateInvitationDto,
	GetWorkspaceInvitationsResponse,
} from "../types/workspace-invitations.types";

function InvitationsPage() {
	const workspace = useWorkspace();

	const currentRole = workspace.members[0].role;

	const [invitations, setInvitations] = useState<Invitation[]>([]);
	const [count, setCount] = useState(0);

	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");

	const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

	const loadInvitations = useCallback(async () => {
		try {
			setError("");

			const response: GetWorkspaceInvitationsResponse =
				await getWorkspaceInvitations(workspace.id);

			setInvitations(response.invitations);
			setCount(response.count);
		} catch (error) {
			setError(
				error instanceof Error
					? error.message
					: "Failed to load invitations."
			);
		} finally {
			setIsLoading(false);
		}
	}, [workspace.id]);

	useEffect(() => {
		loadInvitations();
	}, [loadInvitations]);

	const handleSearchUsers = useCallback(
		(query: string) => {
			return searchUsersForInvitation(workspace.id, query);
		},
		[workspace.id]
	);

	const handleSendInvitation = async (payload: CreateInvitationDto) => {
		await createInvitation(workspace.id, payload);
		await loadInvitations();
	};

return (
    <div>
        {/* Page header */}
        <p className="text-[13px] text-[#6b73a8]">
            {workspace.name} / Invitations
        </p>

        <div>
            <div className="flex flex-wrap items-center gap-[14px]">
                <h1 className="text-[34px] font-bold leading-[1.2] tracking-[-0.02em] text-[#e9ecff]">
                    Invitations
                </h1>

                {count > 0 && (
                    <span className="mt-1 rounded-full border border-[#ffa62b55] bg-[#ffa62b1c] px-3 py-[3px] text-[13px] font-bold text-[#ffa62b]">
                        {count} pending
                    </span>
                )}
            </div>

            <p className="mt-1.5 text-sm text-[#9aa0c3]">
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
            <p className="text-sm text-[#85859d]">
                Loading invitations...
            </p>
        ) : error ? (
            <p className="text-sm text-red-400">
                {error}
            </p>
        ) : invitations.length === 0 ? (
            <div className="mx-auto max-w-[1040px] rounded-2xl border-2 border-dashed border-[#3a4a8c] px-5 py-[60px] text-center text-[#9aa0c3]">
                <h2 className="mb-1 text-lg font-bold text-[#e9ecff]">
                    No pending invitations
                </h2>

                <p className="text-sm">
                    Invitations you send will appear here until they are accepted or cancelled.
                </p>
            </div>
        ) : (
            <div className="mx-auto max-w-[1040px] space-y-4">
                {invitations.map((invitation) => (
                    <div key={invitation.id} className="border-b border-[#ffffff14] py-4">
                        <p>
                            Invited user: {invitation.invitedUser.username}
                        </p>

                        <p>
                            Email: {invitation.invitedUser.email}
                        </p>

                        <p>
                            Role: {invitation.role}
                        </p>

                        <p>
                            Sent by: {invitation.senderUser.username}
                        </p>

                        <p>
                            Sent at: {new Date(
                                invitation.createdAt
                            ).toLocaleString()}
                        </p>
                    </div>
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