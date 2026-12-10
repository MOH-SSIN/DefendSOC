import type { WorkspaceMember } from "../types/members.types";
import Badge from "@/components/ui/Badge";
import WorkspaceRoleBadge from "@/features/workspace/components/WorkspaceRoleBadge";
import ViewProfileButton from "@/features/global/components/ViewProfileButton";
import { useWorkspace } from "@/hooks/useWorkspace";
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
    const workspace = useWorkspace();
    const isActive = member.status === "ACTIVE";

    return (
        <tr className="border-b border-white/[0.06] transition-colors hover:bg-white/[0.02]">
            {/* Member */}
            <td className="px-[22px] py-4">
                <div className="flex flex-col gap-1">
                    <ViewProfileButton
                        profile={member.user}
                        workspace={{ name: workspace.name, role: showRole ? member.role : undefined }}
                        className="w-fit text-left text-sm font-semibold text-text hover:underline"
                    >
                        {member.user.username}
                    </ViewProfileButton>

                    <span className="text-[13px] text-text-muted">
                        {member.user.email}
                    </span>
                </div>
            </td>

            {/* Role: OWNER view only */}
            {showRole && (
                <td className="px-[22px] py-4">
                    <WorkspaceRoleBadge role={member.role} />
                </td>
            )}

            {/* Status */}
            <td className="px-[22px] py-4">
                <Badge tone={isActive ? "success" : "neutral"}>
                    <span
                        className="size-1.5 rounded-full bg-current"
                        aria-hidden="true"
                    />

                    {isActive ? "Active" : "Disabled"}
                </Badge>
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
