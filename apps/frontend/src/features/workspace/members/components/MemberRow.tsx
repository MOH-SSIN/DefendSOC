import type { WorkspaceMember } from "../types/members.types";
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
        OWNER: "text-[#ffa62b]",
        SOC_ADMIN: "text-[#a78bfa]",
        ANALYST: "text-[#38bdf8]",
    };

    const isActive = member.status === "ACTIVE";

    return (
        <tr className="border-b border-white/[0.06] transition-colors hover:bg-white/[0.02]">
            {/* Member */}
            <td className="px-[22px] py-4">
                <div className="flex flex-col gap-1">
                    <span className="text-sm font-semibold text-white">
                        {member.user.username}
                    </span>

                    <span className="text-[13px] text-[#9aa0c3]">
                        {member.user.email}
                    </span>
                </div>
            </td>

            {/* Role: OWNER view only */}
            {showRole && (
                <td className="px-[22px] py-4">
                    <span
                        className={`text-sm font-semibold ${roleStyles[member.role]}`}
                    >
                        {member.role.replace("_", " ")}
                    </span>
                </td>
            )}

            {/* Status */}
            <td className="px-[22px] py-4">
                <div className="flex items-center gap-2">
                    <span
                        className={`h-[7px] w-[7px] rounded-full ${
                            isActive ? "bg-[#6fd9bb]" : "bg-[#8d93b8]"
                        }`}
                    />

                    <span
                        className={`text-sm ${
                            isActive ? "text-[#6fd9bb]" : "text-[#8d93b8]"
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
