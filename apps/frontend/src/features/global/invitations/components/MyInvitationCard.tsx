import { useState } from "react";
import { Check, Loader2, X } from "lucide-react";

import type { PendingInvitation } from "../types/invitation.types";
import { acceptInvitation, rejectInvitation } from "../services/invitation.service";

interface MyInvitationCardProps {
    invitation: PendingInvitation;
    onResolved: (invitationId: string, action: "accept" | "reject") => void;
}

function getRelativeTime(date: string): string {
    const diffInSeconds = Math.floor(
        (Date.now() - new Date(date).getTime()) / 1000
    );

    const minutes = Math.floor(diffInSeconds / 60);
    const hours = Math.floor(diffInSeconds / 3600);
    const days = Math.floor(diffInSeconds / 86400);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;
    if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
    if (days === 1) return "Yesterday";
    return `${days} days ago`;
}

const labelClasses =
    "mb-1 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-text-faint";

function MyInvitationCard({ invitation, onResolved }: MyInvitationCardProps) {
    const [activeAction, setActiveAction] = useState<"accept" | "reject" | null>(null);
    const [error, setError] = useState<string | null>(null);

    const isProcessing = activeAction !== null;

    const handleAction = async (action: "accept" | "reject") => {
        if (isProcessing) return;

        setActiveAction(action);
        setError(null);

        try {
            if (action === "accept") {
                await acceptInvitation(invitation.id);
            } else {
                await rejectInvitation(invitation.id);
            }

            onResolved(invitation.id, action);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Unable to respond to invitation"
            );
            setActiveAction(null);
        }
    };

    return (
        <article
            className="
                grid grid-cols-1 items-center gap-5
                rounded-2xl border border-border
                bg-card bg-[linear-gradient(160deg,#ffffff0b,#ffffff03)]
                p-4 sm:grid-cols-2 sm:gap-6 sm:p-5
                lg:grid-cols-[1.4fr_1.1fr_1fr_auto]
                lg:gap-6 lg:px-[26px] lg:py-[22px]
                transition-colors hover:border-t-[#6d8cff44]
            "
        >
            {/* Workspace */}
            <div className="flex min-w-0 flex-col gap-0.5">
                <span className={labelClasses}>Workspace</span>

                <span className="truncate text-base font-semibold text-text">
                    {invitation.workspace.name}
                </span>

                <span className="truncate text-[13px] text-text-muted">
                    {invitation.workspace.description || "No description"}
                </span>
            </div>

            {/* Sender */}
            <div className="flex min-w-0 flex-col gap-0.5">
                <span className={labelClasses}>Invited by</span>

                <span className="truncate text-base font-semibold text-text">
                    {invitation.senderUser.username}
                </span>

                <span className="truncate text-[13px] text-[#e9ecff80]">
                    {invitation.senderUser.email}
                </span>
            </div>

            {/* Role + date */}
            <div className="flex min-w-0 flex-col gap-0.5">
                <span className={labelClasses}>Joining as</span>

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
                    {getRelativeTime(invitation.createdAt)}
                </span>
            </div>

            {/* Actions */}
            <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
                <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => void handleAction("accept")}
                    className="
                        inline-flex h-[38px] flex-1 cursor-pointer
                        items-center justify-center gap-2 whitespace-nowrap
                        rounded-[10px] bg-primary px-4 text-[13.5px] font-semibold
                        text-white transition-colors hover:bg-primary-hover
                        disabled:cursor-not-allowed disabled:opacity-50
                    "
                >
                    {activeAction === "accept" ? (
                        <Loader2 size={16} className="animate-spin" />
                    ) : (
                        <Check size={16} />
                    )}
                    Accept
                </button>

                <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => void handleAction("reject")}
                    className="
                        inline-flex h-[38px] flex-1 cursor-pointer
                        items-center justify-center gap-2 whitespace-nowrap
                        rounded-[10px] border border-danger/20
                        bg-transparent px-4 text-[13.5px] font-semibold
                        text-danger-text transition-colors
                        hover:border-danger/35 hover:bg-danger/10
                        disabled:cursor-not-allowed disabled:opacity-50
                    "
                >
                    {activeAction === "reject" ? (
                        <Loader2 size={16} className="animate-spin" />
                    ) : (
                        <X size={16} />
                    )}
                    Reject
                </button>
            </div>

            {/* Optional message from the sender */}
            {invitation.message?.trim() && (
                <div className="rounded-xl border border-border bg-white/[0.03] px-4 py-3 sm:col-span-2 lg:col-span-4">
                    <span className={labelClasses}>
                        Message from {invitation.senderUser.username}
                    </span>

                    <p className="mt-1 whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-text-muted">
                        {invitation.message.trim()}
                    </p>
                </div>
            )}

            {error && (
                <p className="text-[12.5px] text-danger-text sm:col-span-2 lg:col-span-4">
                    {error}
                </p>
            )}
        </article>
    );
}

export default MyInvitationCard;
