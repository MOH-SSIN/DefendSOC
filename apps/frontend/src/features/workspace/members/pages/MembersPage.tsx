import { useEffect, useState, useCallback } from "react";

import { useWorkspace } from "@/hooks/useWorkspace";
import { getWorkspaceMembers, updateWorkspaceMember, removeWorkspaceMember } from "../services/members.service";
import type { WorkspaceMember } from "../types/members.types";
import type { WorkspaceRole } from "@/features/global/workspaces/types/workspace.types"
import MembersTable from "../components/MembersTable";

import ConfirmDialog from "@/components/ui/ConfirmDialog";
import SearchBar from "@/components/ui/SearchBar";
import { showToast } from "@/components/ui/toast"

import InviteButton from "@/features/workspace/invitations/components/InviteMemberButton";
import ChangeRoleModal from "../components/ChangeRoleModal";

import InviteMemberModal from "../../invitations/components/InviteMemberModal";
import {
    searchUsersForInvitation,
    createInvitation,
} from "../../invitations/services/workspace-invitations.service";
import type { CreateInvitationDto } from "../../invitations/types/workspace-invitations.types";

type ChangeableRole = Exclude<WorkspaceRole, "OWNER">;

function MembersPage() {
	const workspace = useWorkspace();

	const [members, setMembers] = useState<WorkspaceMember[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	const [selectedMember, setSelectedMember] = useState<WorkspaceMember | null>(null);
    const [actionLoading, setActionLoading] = useState(false);
    const [actionError, setActionError] = useState("");

    const [searchQuery, setSearchQuery] = useState("");

    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

    const [selectedRoleMember, setSelectedRoleMember] = useState<WorkspaceMember | null>(null);

	const currentRole = workspace.members[0].role;
	const showRole = currentRole === "OWNER";

	const description = showRole
		? "Manage SOC admins and analysts in this workspace."
		: "Manage the analysts in this workspace.";

	useEffect(() => {
		async function fetchMembers() {
			try {
				setLoading(true);
				setError("");

				const response = await getWorkspaceMembers(workspace.id);

				setMembers(response.members);
			} catch (error) {
				setError(
					error instanceof Error
						? error.message
						: "Failed to fetch workspace members."
				);
			} finally {
				setLoading(false);
			}
		}

		fetchMembers();
	}, [workspace.id]);

	useEffect(() => {
		const handleMembersUpdated = async (event: Event) => {
			const payload = (event as CustomEvent<{ workspaceId?: string }>).detail;
			if (payload?.workspaceId !== workspace.id) return;

			try {
				const response = await getWorkspaceMembers(workspace.id);
				setMembers(response.members);
				setError("");
			} catch (error) {
				setError(
					error instanceof Error
						? error.message
						: "Failed to refresh workspace members."
				);
			}
		};

		window.addEventListener(
			"defendsoc:workspace-members-updated",
			handleMembersUpdated
		);
		return () => {
			window.removeEventListener(
				"defendsoc:workspace-members-updated",
				handleMembersUpdated
			);
		};
	}, [workspace.id]);

    const filteredMembers = members.filter((member) => {
        const query = searchQuery.trim().toLowerCase();

        return (
            member.user.username.toLowerCase().includes(query) ||
            member.user.email.toLowerCase().includes(query)
        );
    });

    async function handleToggleStatus(member: WorkspaceMember) {
        if (actionLoading) {
            return;
        }

        try {
            setActionLoading(true);
            setActionError("");

            const newStatus =
                member.status === "ACTIVE" ? "DISABLED" : "ACTIVE";

            const response = await updateWorkspaceMember(
                workspace.id,
                member.user.id,
                { status: newStatus }
            );

            setMembers((currentMembers) =>
                currentMembers.map((currentMember) =>
                    currentMember.id === response.updatedMember.id
                        ? response.updatedMember
                        : currentMember
                )
            );

            if (newStatus === "ACTIVE") {
                showToast.success("Member enabled successfully.");
            } else {
                showToast.success("Member disabled successfully.");
            }

        } catch (error) {
            setActionError(
                error instanceof Error
                    ? error.message
                    : "Failed to update member status."
            );
        } finally {
            setActionLoading(false);
        }
    }

    function handleDelete(member: WorkspaceMember) {
        setActionError("");
        setSelectedMember(member);
    }

    async function handleConfirmDelete() {
        if (!selectedMember || actionLoading) {
            return;
        }

        try {
            setActionLoading(true);
            setActionError("");

            await removeWorkspaceMember(
                workspace.id,
                selectedMember.user.id
            );

            showToast.success("Member removed successfully.");

            setMembers((currentMembers) =>
                currentMembers.filter(
                    (member) => member.id !== selectedMember.id
                )
            );

            setSelectedMember(null);
        } catch (error) {
            setActionError(
                error instanceof Error
                    ? error.message
                    : "Failed to delete member."
            );
        } finally {
            setActionLoading(false);
        }
    }

	function handleCancelDelete() {
        if (!actionLoading) {
            setSelectedMember(null);
        }
    }

    function handleInvite() {
        setIsInviteModalOpen(true);
    }

    const handleSearchUsers = useCallback(
        (query: string) => {
            return searchUsersForInvitation(workspace.id, query);
        },
        [workspace.id]
    );

    const handleSendInvitation = async (payload: CreateInvitationDto) => {
        await createInvitation(workspace.id, payload);
        showToast.success("Invitation sent successfully.");
    };

    function handleChangeRole(member: WorkspaceMember) {
        setActionError("");
        setSelectedRoleMember(member);
    }

    async function handleConfirmRoleChange(newRole: ChangeableRole) {
        if (!selectedRoleMember || actionLoading) {
            return;
        }

        try {
            setActionLoading(true);
            setActionError("");

            const response = await updateWorkspaceMember(
                workspace.id,
                selectedRoleMember.user.id,
                { role: newRole }
            );

            showToast.success("Member role updated successfully.");

            setMembers((currentMembers) =>
                currentMembers.map((currentMember) =>
                    currentMember.id === response.updatedMember.id
                        ? response.updatedMember
                        : currentMember
                )
            );

            setSelectedRoleMember(null);
        } catch (error) {
            setActionError(
                error instanceof Error
                    ? error.message
                    : "Failed to update member role."
            );
        } finally {
            setActionLoading(false);
        }
    }

    function handleCancelRoleChange() {
        if (!actionLoading) {
            setSelectedRoleMember(null);
            setActionError("");
        }
    }

	return (
		<div>
			<div className="mb-8">
				<h1 className="mb-2 text-[34px] font-bold leading-tight text-text">
					Members
				</h1>

				<p className="text-sm text-text-muted">
					{description}
				</p>
			</div>

            {/* Search and invite */}
            <div className="mb-5 flex items-center gap-3.5">
                <SearchBar
                    value={searchQuery}
                    onChange={setSearchQuery}
                    placeholder="Search members..."
                    className="max-w-[380px] !bg-card"
                />

                <InviteButton onClick={handleInvite} />
            </div>

			{/* Action error */}
            {actionError && !selectedRoleMember && (
                <p className="mb-4 text-sm text-danger-text">
                    {actionError}
                </p>
            )}

			{loading ? (
				<p className="text-sm text-text-muted">
					Loading members...
				</p>
			) : error ? (
				<p className="text-sm text-danger-text">
					{error}
				</p>
			) : (
				<MembersTable
					members={filteredMembers}
					showRole={showRole}
					onToggleStatus={handleToggleStatus}
					onDelete={handleDelete}
                    onChangeRole={handleChangeRole}
					disabled={actionLoading}
				/>
			)}

			{/* Delete confirmation */}
            <ConfirmDialog
                isOpen={selectedMember !== null}
                title="Delete member"
                message={`Are you sure you want to remove ${selectedMember?.user.username ?? "this member"} from this workspace? This action cannot be undone.`}
                confirmText="Delete"
                loading={actionLoading}
                onConfirm={handleConfirmDelete}
                onCancel={handleCancelDelete}
            />

            {showRole && (
                <ChangeRoleModal
                    member={selectedRoleMember}
                    loading={actionLoading}
                    error={actionError}
                    onClose={handleCancelRoleChange}
                    onConfirm={handleConfirmRoleChange}
                />
            )}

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

export default MembersPage;
