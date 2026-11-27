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
                    border border-border bg-modal
                    p-6 shadow-2xl
                "
            >
                <h2 className="text-lg font-bold text-text">
                    Change member role
                </h2>

                <p className="mt-2 text-sm text-text-muted">
                    Select a new role for{" "}
                    <span className="font-semibold text-text">
                        {member.user.username}
                    </span>.
                </p>

                <div className="mt-6">
                    <label
                        htmlFor="member-role"
                        className="mb-2 block text-sm font-medium text-text-muted"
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
                            w-full rounded-lg border border-border
                            bg-input px-4 py-3 text-sm text-text
                            outline-none transition-colors
                            focus:border-primary
                            disabled:cursor-not-allowed disabled:opacity-50
                        "
                    >
                        <option value="SOC_ADMIN">SOC Admin</option>
                        <option value="ANALYST">Analyst</option>
                    </select>
                </div>

                {error && (
                    <p className="mt-4 text-sm text-danger-text">
                        {error}
                    </p>
                )}

                <div className="mt-6 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="
                            rounded-lg border border-border
                            px-4 py-2.5 text-sm font-semibold text-text-muted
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
                            rounded-lg bg-primary px-4 py-2.5
                            text-sm font-semibold text-text
                            transition-colors hover:bg-primary-hover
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
