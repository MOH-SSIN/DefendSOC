import { apiFetch } from "@/lib/api";
import type {
    InvitationActionResponse,
    MyPendingInvitationsResponse,
} from "../types/invitation.types";

export async function getMyPendingInvitations(signal?: AbortSignal): Promise<MyPendingInvitationsResponse> {
    return apiFetch<MyPendingInvitationsResponse>("/api/v1/users/me/invitations", { signal });
}

export async function acceptInvitation(
    invitationId: string
): Promise<InvitationActionResponse> {
    return apiFetch<InvitationActionResponse>(
        `/api/v1/invitations/${invitationId}/accept`,
        {
            method: "POST",
        }
    );
}

export async function rejectInvitation(
    invitationId: string
): Promise<InvitationActionResponse> {
    return apiFetch<InvitationActionResponse>(
        `/api/v1/invitations/${invitationId}/reject`,
        {
            method: "POST",
        }
    );
}
