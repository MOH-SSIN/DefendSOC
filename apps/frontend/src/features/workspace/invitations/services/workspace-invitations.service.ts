import { apiFetch } from "@/lib/api";

import type {
    InvitationCandidate,
    CreateInvitationDto,
    CreateInvitationResponse,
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