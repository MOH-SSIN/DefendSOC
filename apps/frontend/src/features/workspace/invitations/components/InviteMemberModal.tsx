import { useEffect, useState } from "react";
import { ChevronDown, LoaderCircle, X } from "lucide-react";

import type {
    InvitationCandidate,
    InvitationRole,
    CreateInvitationDto,
} from "../types/workspace-invitations.types";

import UserAvatar from "@/components/ui/UserAvatar";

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

        if (!isOpen || selectedUser || query.length < 2) {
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
                    border border-border
                    bg-modal p-6 shadow-2xl
                "
            >
                {/* Header */}
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-semibold text-text">
                            Invite a member
                        </h2>

                        <p className="mt-1 text-sm text-text-muted">
                            Send an invitation to join this workspace.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="
                            rounded-lg p-2 text-text-muted
                            transition hover:bg-white/[0.06]
                            hover:text-text disabled:cursor-not-allowed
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
                            uppercase tracking-wider text-text-muted
                        "
                    >
                        Email or username
                    </label>

                    {selectedUser ? (
                        <div
                            className="
                                flex items-center justify-between
                                rounded-[10px] border border-primary/40
                                bg-input p-3
                            "
                        >
                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-text">
                                    {selectedUser.username}
                                </p>

                                <p className="truncate text-xs text-text-muted">
                                    {selectedUser.email}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={handleRemoveUser}
                                disabled={isSubmitting}
                                className="
                                    ml-3 rounded-md p-1
                                    text-text-muted transition
                                    hover:bg-white/[0.06]
                                    hover:text-text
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
                                    border border-border
                                    bg-input px-3 py-3
                                    text-sm text-text outline-none
                                    placeholder:text-text-faint
                                    transition
                                    focus:border-primary
                                    focus:ring-4 focus:ring-primary/20
                                "
                            />

                            {/* Search status */}
                            {isSearching && (
                                <div className="absolute right-3 top-3">
                                    <LoaderCircle
                                        size={18}
                                        className="animate-spin text-text-muted"
                                    />
                                </div>
                            )}

                            {/* Suggestions */}
                            {suggestions.length > 0 && (
                                <div
                                    className="
                                        absolute left-0 right-0 top-full z-10
                                        mt-2 max-h-48 overflow-y-auto
                                        rounded-xl border border-border
                                        bg-card shadow-xl
                                    "
                                >
                                    {suggestions.map((user) => (
                                        <button
                                            key={user.id}
                                            type="button"
                                            onClick={() => handleSelectUser(user)}
                                            className="
                                                flex w-full gap-3 px-4 py-3
                                                text-left transition
                                                hover:bg-white/[0.06]
                                                cursor-pointer
                                            "
                                        >
                                            <UserAvatar operator={user} />
                                            <div className="flex min-w-0 flex-col">
                                                <span className="text-sm font-medium text-text">
                                                    {user.username}
                                                </span>

                                                <span className="text-xs text-text-muted">
                                                    {user.email}
                                                </span>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* Search messages */}
                            {!isSearching && searchQuery.trim().length >= 2 && (
                                <>
                                    {searchError && (
                                        <p className="mt-2 text-xs text-danger-text">
                                            {searchError}
                                        </p>
                                    )}

                                    {!searchError &&
                                        hasSearched &&
                                        suggestions.length === 0 && (
                                            <p className="mt-2 text-xs text-text-muted">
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
                            uppercase tracking-wider text-text-muted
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
                                    border border-border
                                    bg-input px-3 py-3
                                    text-sm text-text outline-none
                                    transition
                                    focus:border-primary
                                    focus:ring-4 focus:ring-primary/20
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
                                    right-3 top-3.5 text-text-muted
                                "
                            />
                        </div>
                    ) : (
                        <div
                            className="
                                rounded-[10px] border border-border
                                bg-input px-3 py-3
                                text-sm text-role-analyst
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
                            uppercase tracking-wider text-text-muted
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
                            border border-border
                            bg-input p-3
                            text-sm text-text outline-none
                            placeholder:text-text-faint
                            transition
                            focus:border-primary
                            focus:ring-4 focus:ring-primary/20
                            disabled:cursor-not-allowed
                        "
                    />

                    <p className="mt-1 text-right text-xs text-text-faint">
                        {message.length}/255
                    </p>
                </div>

                {/* Submission error */}
                {submitError && (
                    <p className="mb-4 text-sm text-danger-text">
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
                            rounded-lg border border-border
                            px-4 py-2.5 text-sm font-medium
                            text-text-muted transition
                            hover:bg-white/[0.05] hover:text-text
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
                            bg-primary px-4 py-2.5
                            text-sm font-semibold text-text
                            transition hover:bg-primary-hover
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