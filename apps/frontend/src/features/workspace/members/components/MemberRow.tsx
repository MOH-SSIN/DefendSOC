import type { WorkspaceMember } from "../types/members.types";
import { getWorkspaceRoleLabel } from "@/features/global/workspaces/utils/workspace-role-label";
import UserAvatar from "@/components/ui/UserAvatar";
import MemberActions from "./MemberActions";

interface MemberRowProps {
    member: WorkspaceMember;
    showRole: boolean;
    onToggleStatus: (member: WorkspaceMember) => void;
    onDelete: (member: WorkspaceMember) => void;
    onChangeRole: (member: WorkspaceMember) => void;
    disabled?: boolean;
}

function MemberRow({
    member,
    showRole,
    onToggleStatus,
    onDelete,
    onChangeRole,
    disabled = false,
}: MemberRowProps) {

    const roleStyles = {
        OWNER: "text-role-owner",
        SOC_ADMIN: "text-role-admin",
        ANALYST: "text-role-analyst",
    };

    const isActive = member.status === "ACTIVE";

    return (
        <tr className="border-b border-white/[0.06] transition-colors hover:bg-white/[0.02]">
            {/* Member */}
            <td className="px-[22px] py-4">
                <div className="flex items-center gap-3">
                    <UserAvatar operator={member.user} size="sm" />

                    <div className="flex min-w-0 flex-col gap-1">
                        <span className="truncate text-sm font-semibold text-text">
                            {member.user.username}
                        </span>

                        <span className="truncate text-[13px] text-text-muted">
                            {member.user.email}
                        </span>
                    </div>
                </div>
            </td>

            {/* Role: OWNER view only */}
            {showRole && (
                <td className="px-[22px] py-4">
                    <span
                        className={`text-sm font-semibold ${roleStyles[member.role]}`}
                    >
                        {getWorkspaceRoleLabel(member.role)}
                    </span>
                </td>
            )}

            {/* Status */}
            <td className="px-[22px] py-4">
                <div className="flex items-center gap-2">
                    <span
                        className={`h-[7px] w-[7px] rounded-full ${
                            isActive ? "bg-success" : "bg-text-muted"
                        }`}
                    />

                    <span
                        className={`text-sm ${
                            isActive ? "text-success" : "text-text-muted"
                        }`}
                    >
                        {isActive ? "Active" : "Disabled"}
                    </span>
                </div>
            </td>

            {/* Actions */}
            <td className="px-[22px] py-4">
                <MemberActions
                    status={member.status}
                    showChangeRole={showRole}
                    onToggleStatus={() => onToggleStatus(member)}
                    onDelete={() => onDelete(member)}
                    onChangeRole={() => onChangeRole(member)}
                    disabled={disabled}
                />
            </td>
        </tr>
    );
}

export default MemberRow;
