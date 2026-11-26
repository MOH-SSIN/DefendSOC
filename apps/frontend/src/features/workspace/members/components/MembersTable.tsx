import type { WorkspaceMember } from "../types/members.types";
import MemberRow from "./MemberRow";

interface MembersTableProps {
    members: WorkspaceMember[];
    showRole: boolean;
    onToggleStatus: (member: WorkspaceMember) => void;
    onDelete: (member: WorkspaceMember) => void;
    onChangeRole: (member: WorkspaceMember) => void;
    disabled?: boolean;
}

function MembersTable({
    members,
    showRole,
    onToggleStatus,
    onDelete,
    onChangeRole,
    disabled = false,
}: MembersTableProps) {
    return (
        <div className="
            w-full overflow-x-auto rounded-2xl border border-white/[0.08]
            bg-gradient-to-b from-[#0d0e29] to-[#0b0c24]
        ">
            <table className="w-full min-w-[560px] border-collapse text-left">
                {/* header */}
                <thead>
                    <tr className="border-b border-white/[0.08]">
                        <th className="
                            px-[22px] py-4 text-xs font-semibold
                            uppercase tracking-[0.12em] text-[#6b73a8]
                        ">
                            Member
                        </th>

                        {showRole && (
                            <th className="
                                px-[22px] py-4 text-xs font-semibold
                                uppercase tracking-[0.12em] text-[#6b73a8]
                            ">
                                Role
                            </th>
                        )}

                        <th className="
                            px-[22px] py-4 text-xs font-semibold
                            uppercase tracking-[0.12em] text-[#6b73a8]
                        ">
                            Status
                        </th>

                        <th className="
                            px-[22px] py-4 text-xs font-semibold
                            uppercase tracking-[0.12em] text-[#6b73a8]
                        ">
                            Actions
                        </th>
                    </tr>
                </thead>

                {/* body */}
                <tbody>
                    {members.length > 0 ? (
                        members.map((member) => (
                            <MemberRow
                                key={member.id}
                                member={member}
                                showRole={showRole}
                                onToggleStatus={onToggleStatus}
                                onDelete={onDelete}
                                onChangeRole={onChangeRole}
                                disabled={disabled}
                            />
                        ))
                    ) : (
                        <tr>
                            <td
                                colSpan={showRole ? 4 : 3}
                                className="px-6 py-12 text-center text-sm text-[#858bac]"
                            >
                                No members found.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}

export default MembersTable;
