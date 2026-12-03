export interface InvitationActionResponse {
    message: string;
}

export type InvitationRole = "SOC_ADMIN" | "ANALYST";

export interface PendingInvitation {
    id: string;
    workspaceId: string;
    invitedUserId: string;
    senderUserId: string;
    role: InvitationRole;
    status: "PENDING";
    message: string | null;
    createdAt: string;
    updatedAt: string;
    workspace: {
        id: string;
        name: string;
        description: string | null;
    };
    senderUser: {
        id: string;
        username: string;
        email: string;
    };
}

export interface MyPendingInvitationsResponse {
    count: number;
    invitations: PendingInvitation[];
}
