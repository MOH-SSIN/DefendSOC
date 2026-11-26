export type InvitationRole = "SOC_ADMIN" | "ANALYST";

export type InvitationStatus = "PENDING";

export interface InvitationCandidate {
    id: string;
    username: string;
    email: string;
    avatarUrl: string | null;
}

export interface CreateInvitationDto {
    identifier: string;
    role: InvitationRole;
    message?: string;
}

export interface InvitationUser {
    id: string;
    username: string;
    email: string;
}

export interface Invitation {
    id: string;
    workspaceId: string;
    invitedUserId: string;
    senderUserId: string;
    role: InvitationRole;
    status: InvitationStatus;
    message: string | null;
    createdAt: string;
    updatedAt: string;
    invitedUser: InvitationUser;
    senderUser: InvitationUser;
}

export interface CreateInvitationResponse {
    message: string;
    invitation: Invitation;
}

export interface GetWorkspaceInvitationsResponse {
    count: number;
    invitations: Invitation[];
}

export interface CancelInvitationResponse {
    message: string;
}
