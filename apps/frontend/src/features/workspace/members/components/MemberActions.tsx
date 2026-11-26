import { ArrowLeftRight, UserCheck, UserX, Trash2 } from "lucide-react";

import type { WorkspaceMemberStatus } from "../types/members.types";

interface MemberActionsProps {
    status: WorkspaceMemberStatus;
    showChangeRole: boolean;
    onToggleStatus: () => void;
    onDelete: () => void;
    onChangeRole: () => void;
    disabled?: boolean;
}

function MemberActions({
    status,
    showChangeRole,
    onToggleStatus,
    onDelete,
    onChangeRole,
    disabled = false,
}: MemberActionsProps) {
    const isActive = status === "ACTIVE";

    return (
        <div className="flex items-center gap-2">
            {/* Change Role: OWNER only */}
            {showChangeRole && (
                <button
                    type="button"
                    onClick={onChangeRole}
                    disabled={disabled}
                    title="Change member role"
                    aria-label="Change member role"
                    className="
                        flex h-[34px] w-[34px] items-center justify-center
                        rounded-lg border border-[#a78bfa]/20
                        text-[#a78bfa] transition-colors
                        hover:bg-[#a78bfa]/10
                        disabled:cursor-not-allowed disabled:opacity-50
                    "
                >
                    <ArrowLeftRight size={16} />
                </button>
            )}
            {/* Enable / Disable */}
            <button
                type="button"
                onClick={onToggleStatus}
                disabled={disabled}
                title={isActive ? "Disable member" : "Enable member"}
                aria-label={isActive ? "Disable member" : "Enable member"}
                className={`
                    flex h-[34px] w-[34px] items-center justify-center
                    rounded-lg border transition-colors
                    disabled:cursor-not-allowed disabled:opacity-50
                    ${
                        isActive
                            ? "border-[#e0b674]/20 text-[#e0b674] hover:bg-[#e0b674]/10"
                            : "border-[#6fd9bb]/20 text-[#6fd9bb] hover:bg-[#6fd9bb]/10"
                    }
                `}
            >
                {isActive ? (
                    <UserX size={16} />
                ) : (
                    <UserCheck size={16} />
                )}
            </button>

            {/* Delete */}
            <button
                type="button"
                onClick={onDelete}
                disabled={disabled}
                title="Delete member"
                aria-label="Delete member"
                className="
                    flex h-[34px] w-[34px] items-center justify-center
                    rounded-lg border border-[#e58a93]/20
                    text-[#e58a93] transition-colors
                    hover:bg-[#e58a93]/10
                    disabled:cursor-not-allowed disabled:opacity-50
                "
            >
                <Trash2 size={16} />
            </button>
        </div>
    );
}

export default MemberActions;
