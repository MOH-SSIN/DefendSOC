import { apiFetch } from "@/lib/api";

import type {
    InvitationCandidate,
    CreateInvitationDto,
    CreateInvitationResponse,
    GetWorkspaceInvitationsResponse,
    CancelInvitationResponse,
} from "../types/workspace-invitations.types";

export async function searchUsersForInvitation(
    workspaceId: string,
    search: string
): Promise<InvitationCandidate[]> {
    return apiFetch<InvitationCandidate[]>(
        `/api/v1/workspaces/${workspaceId}/invitations/search?search=${encodeURIComponent(search)}`
    );
}

export async function createInvitation(
    workspaceId: string,
    dto: CreateInvitationDto
): Promise<CreateInvitationResponse> {
    return apiFetch<CreateInvitationResponse>(
        `/api/v1/workspaces/${workspaceId}/invitations`,
        {
            method: "POST",
            body: JSON.stringify(dto),
        }
    );
}

export async function getWorkspaceInvitations(
    workspaceId: string
): Promise<GetWorkspaceInvitationsResponse> {
    return apiFetch<GetWorkspaceInvitationsResponse>(
        `/api/v1/workspaces/${workspaceId}/invitations`
    );
}

export async function cancelWorkspaceInvitation(
    workspaceId: string,
    invitationId: string
): Promise<CancelInvitationResponse> {
    return apiFetch<CancelInvitationResponse>(
        `/api/v1/workspaces/${workspaceId}/invitations/${invitationId}`,
        {
            method: "DELETE",
        }
    );
}
