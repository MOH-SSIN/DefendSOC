import { useEffect, useState } from "react";
import { ChevronDown, LoaderCircle, X } from "lucide-react";

import type {
    InvitationCandidate,
    InvitationRole,
    CreateInvitationDto,
} from "../types/workspace-invitations.types";

type WorkspaceRole = "OWNER" | "SOC_ADMIN";

interface InviteMemberModalProps {
    isOpen: boolean;
    workspaceRole: WorkspaceRole;
    onClose: () => void;
    onSearchUsers: (query: string) => Promise<InvitationCandidate[]>;
    onSendInvitation: (payload: CreateInvitationDto) => Promise<void>;
}

function InviteMemberModal({
    isOpen,
    workspaceRole,
    onClose,
    onSearchUsers,
    onSendInvitation,
}: InviteMemberModalProps) {
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedUser, setSelectedUser] = useState<InvitationCandidate | null>(null);
    const [suggestions, setSuggestions] = useState<InvitationCandidate[]>([]);
    const [selectedRole, setSelectedRole] = useState<InvitationRole>("ANALYST");
    const [message, setMessage] = useState("");

    const [isSearching, setIsSearching] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);
    const [searchError, setSearchError] = useState("");

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");

    const showRoleSelector = workspaceRole === "OWNER";

    // Search users with a debounce
    useEffect(() => {
        const query = searchQuery.trim();

        if (!isOpen || selectedUser || query.length < 1) {
            setSuggestions([]);
            setIsSearching(false);
            setHasSearched(false);
            setSearchError("");
            return;
        }

        let ignore = false;

        const timeoutId = setTimeout(async () => {
            setIsSearching(true);
            setHasSearched(false);
            setSearchError("");

            try {
                const results = await onSearchUsers(query);

                if (!ignore) {
                    setSuggestions(results);
                    setHasSearched(true);
                }
            } catch (error) {
                if (!ignore) {
                    setSearchError(
                        error instanceof Error
                            ? error.message
                            : "Failed to search users."
                    );
                }
            } finally {
                if (!ignore) {
                    setIsSearching(false);
                }
            }
        }, 300);

        return () => {
            ignore = true;
            clearTimeout(timeoutId);
        };
    }, [searchQuery, selectedUser, isOpen, onSearchUsers]);

    // Reset form when modal closes
    useEffect(() => {
        if (!isOpen) {
            setSearchQuery("");
            setSelectedUser(null);
            setSuggestions([]);
            setSelectedRole("ANALYST");
            setMessage("");
            setIsSearching(false);
            setHasSearched(false);
            setSearchError("");
            setIsSubmitting(false);
            setSubmitError("");
        }
    }, [isOpen]);

    if (!isOpen) {
        return null;
    }

    function handleSelectUser(user: InvitationCandidate) {
        setSelectedUser(user);
        setSearchQuery("");
        setSuggestions([]);
        setSearchError("");
        setSubmitError("");
    }

    function handleRemoveUser() {
        setSelectedUser(null);
        setSearchQuery("");
        setSubmitError("");
    }

    async function handleSubmit() {
        if (!selectedUser || isSubmitting) {
            return;
        }

        setIsSubmitting(true);
        setSubmitError("");

        try {
            await onSendInvitation({
                identifier: selectedUser.email,
                role: selectedRole,
                message: message.trim() || undefined,
            });

            onClose();
        } catch (error) {
            setSubmitError(
                error instanceof Error
                    ? error.message
                    : "Failed to send invitation."
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div
            className="
                fixed inset-0 z-50 flex items-center
                justify-center bg-black/70 p-4
            "
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !isSubmitting) {
                    onClose();
                }
            }}
        >
            <div
                className="
                    w-full max-w-[480px] rounded-2xl
                    border border-white/[0.08]
                    bg-[#0b0c24] p-6 shadow-2xl
                "
            >
                {/* Header */}
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-semibold text-white">
                            Invite a member
                        </h2>

                        <p className="mt-1 text-sm text-[#858bac]">
                            Send an invitation to join this workspace.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="
                            rounded-lg p-2 text-[#858bac]
                            transition hover:bg-white/[0.06]
                            hover:text-white disabled:cursor-not-allowed
                        "
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* User search */}
                <div className="mb-5">
                    <label
                        htmlFor="invite-user"
                        className="
                            mb-2 block text-xs font-semibold
                            uppercase tracking-wider text-[#9aa0c3]
                        "
                    >
                        Email or username
                    </label>

                    {selectedUser ? (
                        <div
                            className="
                                flex items-center justify-between
                                rounded-[10px] border border-[#3b82f6]/40
                                bg-[#050514] p-3
                            "
                        >
                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-white">
                                    {selectedUser.username}
                                </p>

                                <p className="truncate text-xs text-[#858bac]">
                                    {selectedUser.email}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={handleRemoveUser}
                                disabled={isSubmitting}
                                className="
                                    ml-3 rounded-md p-1
                                    text-[#858bac] transition
                                    hover:bg-white/[0.06]
                                    hover:text-white
                                    disabled:cursor-not-allowed
                                "
                            >
                                <X size={17} />
                            </button>
                        </div>
                    ) : (
                        <div className="relative">
                            <input
                                id="invite-user"
                                type="text"
                                value={searchQuery}
                                onChange={(event) => setSearchQuery(event.target.value)}
                                placeholder="Enter an email or username..."
                                autoComplete="off"
                                className="
                                    w-full rounded-[10px]
                                    border border-white/[0.08]
                                    bg-[#050514] px-3 py-3
                                    text-sm text-white outline-none
                                    placeholder:text-[#5d6390]
                                    transition
                                    focus:border-[#3b82f6]
                                    focus:ring-4 focus:ring-[#3b82f6]/20
                                "
                            />

                            {/* Search status */}
                            {isSearching && (
                                <div className="absolute right-3 top-3">
                                    <LoaderCircle
                                        size={18}
                                        className="animate-spin text-[#858bac]"
                                    />
                                </div>
                            )}

                            {/* Suggestions */}
                            {suggestions.length > 0 && (
                                <div
                                    className="
                                        absolute left-0 right-0 top-full z-10
                                        mt-2 max-h-48 overflow-y-auto
                                        rounded-xl border border-white/[0.08]
                                        bg-[#10112c] shadow-xl
                                    "
                                >
                                    {suggestions.map((user) => (
                                        <button
                                            key={user.id}
                                            type="button"
                                            onClick={() => handleSelectUser(user)}
                                            className="
                                                flex w-full flex-col px-4 py-3
                                                text-left transition
                                                hover:bg-white/[0.06]
                                                cursor-pointer
                                            "
                                        >
                                            <span className="text-sm font-medium text-white">
                                                {user.username}
                                            </span>

                                            <span className="text-xs text-[#858bac]">
                                                {user.email}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* Search messages */}
                            {!isSearching && searchQuery.trim().length >= 1 && (
                                <>
                                    {searchError && (
                                        <p className="mt-2 text-xs text-red-400">
                                            {searchError}
                                        </p>
                                    )}

                                    {!searchError &&
                                        hasSearched &&
                                        suggestions.length === 0 && (
                                            <p className="mt-2 text-xs text-[#858bac]">
                                                No users found.
                                            </p>
                                        )}
                                </>
                            )}
                        </div>
                    )}
                </div>

                {/* Role */}
                <div className="mb-5">
                    <label
                        className="
                            mb-2 block text-xs font-semibold
                            uppercase tracking-wider text-[#9aa0c3]
                        "
                    >
                        Workspace role
                    </label>

                    {showRoleSelector ? (
                        <div className="relative">
                            <select
                                value={selectedRole}
                                onChange={(event) =>
                                    setSelectedRole(event.target.value as InvitationRole)
                                }
                                disabled={isSubmitting}
                                className="
                                    w-full appearance-none rounded-[10px]
                                    border border-white/[0.08]
                                    bg-[#050514] px-3 py-3
                                    text-sm text-white outline-none
                                    transition
                                    focus:border-[#3b82f6]
                                    focus:ring-4 focus:ring-[#3b82f6]/20
                                    disabled:cursor-not-allowed
                                "
                            >
                                <option value="SOC_ADMIN">SOC Admin</option>
                                <option value="ANALYST">Analyst</option>
                            </select>

                            <ChevronDown
                                size={17}
                                className="
                                    pointer-events-none absolute
                                    right-3 top-3.5 text-[#858bac]
                                "
                            />
                        </div>
                    ) : (
                        <div
                            className="
                                rounded-[10px] border border-white/[0.08]
                                bg-[#050514] px-3 py-3
                                text-sm text-[#38bdf8]
                            "
                        >
                            Analyst
                        </div>
                    )}
                </div>

                {/* Optional message */}
                <div className="mb-5">
                    <label
                        htmlFor="invite-message"
                        className="
                            mb-2 block text-xs font-semibold
                            uppercase tracking-wider text-[#9aa0c3]
                        "
                    >
                        Message{" "}
                        <span className="font-normal normal-case">
                            (optional)
                        </span>
                    </label>

                    <textarea
                        id="invite-message"
                        value={message}
                        onChange={(event) => setMessage(event.target.value)}
                        maxLength={255}
                        rows={3}
                        disabled={isSubmitting}
                        placeholder="Add a message to your invitation..."
                        className="
                            w-full resize-none rounded-[10px]
                            border border-white/[0.08]
                            bg-[#050514] p-3
                            text-sm text-white outline-none
                            placeholder:text-[#5d6390]
                            transition
                            focus:border-[#3b82f6]
                            focus:ring-4 focus:ring-[#3b82f6]/20
                            disabled:cursor-not-allowed
                        "
                    />

                    <p className="mt-1 text-right text-xs text-[#6b73a8]">
                        {message.length}/255
                    </p>
                </div>

                {/* Submission error */}
                {submitError && (
                    <p className="mb-4 text-sm text-red-400">
                        {submitError}
                    </p>
                )}

                {/* Footer */}
                <div className="flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="
                            rounded-lg border border-white/[0.08]
                            px-4 py-2.5 text-sm font-medium
                            text-[#9aa0c3] transition
                            hover:bg-white/[0.05] hover:text-white
                            disabled:cursor-not-allowed
                        "
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={!selectedUser || isSubmitting}
                        className="
                            flex items-center gap-2 rounded-lg
                            bg-[#3b82f6] px-4 py-2.5
                            text-sm font-semibold text-white
                            transition hover:bg-[#2563eb]
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                        "
                    >
                        {isSubmitting && (
                            <LoaderCircle size={16} className="animate-spin" />
                        )}

                        {isSubmitting ? "Sending..." : "Send invitation"}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default InviteMemberModal;