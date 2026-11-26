
import { useState } from "react";

import type { WorkspaceRole } from "@/features/global/workspaces/types/workspace.types";
import type { WorkspaceMember } from "../types/members.types";

type ChangeableRole = Exclude<WorkspaceRole, "OWNER">;

interface ChangeRoleModalProps {
    member: WorkspaceMember | null;
    loading: boolean;
    error: string;
    onClose: () => void;
    onConfirm: (newRole: ChangeableRole) => void;
}

function ChangeRoleModal({
    member,
    loading,
    error,
    onClose,
    onConfirm,
}: ChangeRoleModalProps) {
    const [selectedRole, setSelectedRole] = useState<ChangeableRole>(
        member?.role === "SOC_ADMIN" ? "SOC_ADMIN" : "ANALYST"
    );

    if (!member) {
        return null;
    }

    return (
        <div
            className="
                fixed inset-0 z-50 flex items-center justify-center
                bg-black/70 px-4 backdrop-blur-sm
            "
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !loading) {
                    onClose();
                }
            }}
        >
            <div
                className="
                    w-full max-w-[440px] rounded-2xl
                    border border-white/[0.08] bg-[#0b0c24]
                    p-6 shadow-2xl
                "
            >
                <h2 className="text-lg font-bold text-white">
                    Change member role
                </h2>

                <p className="mt-2 text-sm text-[#9aa0c3]">
                    Select a new role for{" "}
                    <span className="font-semibold text-white">
                        {member.user.username}
                    </span>.
                </p>

                <div className="mt-6">
                    <label
                        htmlFor="member-role"
                        className="mb-2 block text-sm font-medium text-[#9aa0c3]"
                    >
                        Role
                    </label>

                    <select
                        id="member-role"
                        value={selectedRole}
                        onChange={(event) =>
                            setSelectedRole(event.target.value as ChangeableRole)
                        }
                        disabled={loading}
                        className="
                            w-full rounded-lg border border-white/[0.08]
                            bg-[#070818] px-4 py-3 text-sm text-white
                            outline-none transition-colors
                            focus:border-[#3b82f6]
                            disabled:cursor-not-allowed disabled:opacity-50
                        "
                    >
                        <option value="SOC_ADMIN">SOC Admin</option>
                        <option value="ANALYST">Analyst</option>
                    </select>
                </div>

                {error && (
                    <p className="mt-4 text-sm text-[#e58a93]">
                        {error}
                    </p>
                )}

                <div className="mt-6 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="
                            rounded-lg border border-white/[0.08]
                            px-4 py-2.5 text-sm font-semibold text-[#aab0d0]
                            transition-colors hover:bg-white/[0.04]
                            disabled:cursor-not-allowed disabled:opacity-50
                        "
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={() => onConfirm(selectedRole)}
                        disabled={loading || selectedRole === member.role}
                        className="
                            rounded-lg bg-[#3b82f6] px-4 py-2.5
                            text-sm font-semibold text-white
                            transition-colors hover:bg-[#2563eb]
                            disabled:cursor-not-allowed disabled:opacity-50
                        "
                    >
                        {loading ? "Updating..." : "Save changes"}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default ChangeRoleModal;
