import { X } from "lucide-react";

import type { Invitation } from "../types/workspace-invitations.types";

interface InvitationCardProps {
    invitation: Invitation;
    onCancel: (invitationId: string) => void;
}

function getRelativeTime(date: string): string {
    const now = new Date();
    const createdAt = new Date(date);

    const diffInSeconds = Math.floor(
        (now.getTime() - createdAt.getTime()) / 1000
    );

    const minutes = Math.floor(diffInSeconds / 60);
    const hours = Math.floor(diffInSeconds / 3600);
    const days = Math.floor(diffInSeconds / 86400);

    if (minutes < 1) {
        return "Just now";
    }

    if (minutes < 60) {
        return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;
    }

    if (hours < 24) {
        return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
    }

    if (days === 1) {
        return "Yesterday";
    }

    return `${days} days ago`;
}

function InvitationCard({
    invitation,
    onCancel,
}: InvitationCardProps) {
    const sentAt = getRelativeTime(invitation.createdAt);

    const senderRole = invitation.senderUser.workspaceMembers.find(
        (member) => member.workspaceId === invitation.workspaceId
    )?.role;

    return (
        <article
            className="
                grid grid-cols-1 items-center gap-5
                rounded-2xl border border-border
                bg-[linear-gradient(160deg,#ffffff0b,#ffffff03),var(--color-card)]
                p-4 sm:grid-cols-2 sm:gap-6 sm:p-5
                lg:grid-cols-[1.1fr_1.4fr_1fr_auto]
                lg:gap-6 lg:px-[26px] lg:py-[22px]
                transition-colors hover:border-t-[#6d8cff44]
            "
        >
            {/* Sender */}
            <div className="flex min-w-0 flex-col gap-0.5">
                <span className="mb-1 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-text-faint">
                    Sent by
                </span>

                <span className="truncate text-base font-semibold text-text">
                    {invitation.senderUser.username}
                </span>

                <span className="text-[13px] text-text-muted">
                    {senderRole === "OWNER"
                        ? "Owner"
                        : senderRole === "SOC_ADMIN"
                            ? "SOC Admin"
                            : "Unknown role"}
                </span>
            </div>

            {/* Invited user */}
            <div className="flex min-w-0 flex-col gap-0.5">
                <span className="mb-1 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-text-faint">
                    Invited user
                </span>

                <span className="truncate text-base font-semibold text-text">
                    {invitation.invitedUser.username}
                </span>

                <span className="truncate text-[13px] text-[#e9ecff80]">
                    {invitation.invitedUser.email}
                </span>
            </div>

            {/* Invitation role and date */}
            <div className="flex min-w-0 flex-col gap-0.5">
                <span className="mb-1 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-text-faint">
                    Joining as
                </span>

                <span
                    className={`
                        text-sm font-bold tracking-[0.06em]
                        ${invitation.role === "SOC_ADMIN"
                            ? "text-role-admin"
                            : "text-role-analyst"}
                    `}
                >
                    {invitation.role}
                </span>

                <span className="text-[13px] text-text-muted">
                    {sentAt}
                </span>
            </div>

            {/* Cancel button */}
            <button
                type="button"
                onClick={() => onCancel(invitation.id)}
                className="
                    inline-flex h-[38px] w-full cursor-pointer
                    items-center justify-center gap-2 whitespace-nowrap
                    rounded-[10px] border border-danger/20
                    bg-transparent px-4 text-[13.5px] font-semibold
                    text-danger-text transition-colors
                    hover:border-danger/35 hover:bg-danger/10
                    sm:col-span-2 lg:col-span-1 lg:w-auto
                "
            >
                <X size={16} />
                Cancel invitation
            </button>
        </article>
    );
}

export default InvitationCard;
