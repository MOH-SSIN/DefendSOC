import { useEffect, useState } from 'react';
import { Loader2, Search, Send, ShieldPlus, UserCheck, X } from 'lucide-react';
import { dmService } from '../services/dm.service';
import type { OperatorProfile } from '../types/dm.types';
import UserAvatar from '@/components/ui/UserAvatar';

interface AddFriendModalProps {
    isOpen: boolean;
    currentUserId: string;
    existingFriendIds: Set<string>;
    onClose: () => void;    
    onRequestSent: () => void;
}

export function AddFriendModal({
    isOpen,
    currentUserId,
    existingFriendIds,
    onClose,
    onRequestSent,
}: AddFriendModalProps) {
    const [query, setQuery] = useState('');
    const [inviteNote, setInviteNote] = useState('');
    const [results, setResults] = useState<OperatorProfile[]>([]);
    const [selectedUser, setSelectedUser] = useState<OperatorProfile | null>(null);
    const [isSearching, setIsSearching] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    // clear state when modal is X || Cancel
    useEffect(() => {
        if (!isOpen) return;
        setQuery('');
        setInviteNote('');
        setResults([]);
        setSelectedUser(null);
        setErrorMsg(null);
        setSuccessMsg(null);
    }, [isOpen]);

    // Search for users when query changes
    useEffect(() => {
        if (!isOpen || selectedUser) return;
        const trimmed = query.trim();
        if (trimmed.length < 3) {
            setResults([]);
            return;
        }

        const timer = window.setTimeout(async () => {
            setIsSearching(true);
            try {
                const matches = await dmService.searchUser(trimmed);
                setResults(matches.filter((user) => user.id !== currentUserId));
            } finally {
                setIsSearching(false);
            }
        }, 300);

        return () => window.clearTimeout(timer);
    }, [query, isOpen, selectedUser, currentUserId]);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isSending) return;

        setIsSending(true);
        setErrorMsg(null);
        setSuccessMsg(null);

        try {
            await dmService.sendFriendRequest(selectedUser?.id || '', inviteNote);
            setSuccessMsg('Friend request sent.');
            onRequestSent();
            window.setTimeout(() => {
                onClose();
            }, 900);
        } catch (err) {
            setErrorMsg(
                err instanceof Error ? err.message : 'Unable to send friend request. Please try again later.'
            );
        } finally {
            setIsSending(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md overflow-hidden rounded-2xl border border-cyan-500/30 bg-[#0B1120] shadow-[0_25px_70px_rgba(2,6,23,0.95)]">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-800 bg-[#080C14] px-5 py-4">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
                            <ShieldPlus className="h-4 w-4" />
                        </div>
                        <div>
                            <h2 className="text-sm font-semibold text-slate-100">
                                Add Friend
                            </h2>
                            <p className="text-[11px] text-slate-400">
                                Establish an encrypted global 1-on-1 Friendship
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-5">
                    <div>
                        <label className="block font-mono text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
                            {/* fix tilda */}
                            Username or Email <span className="flex inline text-[8px] text-red-600">*</span>
                        </label>
                        <div className="relative mt-1.5">
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
                            <input
                                type="text"
                                value={query}
                                onChange={(e) => {
                                    setQuery(e.target.value);
                                    setSelectedUser(null);
                                    setErrorMsg(null);
                                }}
                                placeholder="e.g. friend123 or friend@gmial.com"
                                className="w-full rounded-xl border border-slate-800 bg-[#080C14] py-2.5 pr-9 pl-9 text-xs text-slate-100 placeholder-slate-500 transition focus:border-cyan-500/60 focus:outline-none"
                            />
                            {isSearching && (
                                <Loader2 className="absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 animate-spin text-cyan-400" />
                            )}
                        </div>

                        {/* Search Results */}
                        {results.length > 0 && (
                            <div className="mt-2 max-h-48 overflow-y-auto divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#080C14]">
                                {results.map((user) => {
                                    const alreadyFriend = existingFriendIds.has(user.id);
                                    return (
                                        <button
                                            key={user.id}
                                            type="button"
                                            disabled={alreadyFriend}
                                            onClick={() => {
                                                setSelectedUser(user);
                                                setQuery(user.username);
                                                setResults([]);
                                            }}
                                            className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-xs transition hover:bg-[#131C31] disabled:opacity-50"
                                        >
                                            <div className="flex min-w-0 items-center gap-2.5">
                                                <UserAvatar operator={user} size="sm" />
                                                <div className="min-w-0">
                                                    <p className="truncate font-medium text-slate-100">
                                                        {user.username}
                                                    </p>
                                                    {user.email && (
                                                        <p className="truncate text-[11px] text-slate-500">
                                                            {user.email}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            {alreadyFriend ? (
                                                <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-green-500">
                                                    <UserCheck className="h-3 w-3" /> Already friend
                                                </span>
                                            ) : (
                                                <span className="text-sm font-italic text-blue-300 cursor-pointer transition hover:text-cyan-400">
                                                    Select
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {/* Selected User Profile Preview Card */}
                        {selectedUser && (
                            <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl border border-cyan-500/35 bg-cyan-500/10 p-3">
                                <div className="flex min-w-0 items-center gap-3">
                                    <UserAvatar operator={selectedUser} size="md" />
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <p className="truncate text-xs font-semibold text-slate-100">
                                                {selectedUser.username.at(0)?.toUpperCase() + selectedUser.username.slice(1).toLowerCase()}
                                            </p>
                                            <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-cyan-300">
                                                {selectedUser.isEmailVerified ? 'VERIFIED' : 'UNVERIFIED'}
                                            </span>
                                        </div>
                                        <p className="truncate text-[11px] text-slate-400">
                                            {selectedUser.bio}
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    title="Clear selection"
                                    onClick={() => {
                                        setSelectedUser(null);
                                        setQuery('');
                                    }}
                                    className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800/80 hover:text-slate-200"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        )}
                    </div>

                    <div>
                        <label className="block font-mono text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
                            Message (Optional)
                        </label>
                        <input
                            type="text"
                            maxLength={140}
                            value={inviteNote}
                            onChange={(e) => setInviteNote(e.target.value)}
                            placeholder="eg. I'd like to connect with you..."
                            className="mt-1.5 w-full rounded-xl border border-slate-800 bg-[#080C14] px-3 py-2.5 text-xs text-slate-100 placeholder-slate-500 transition focus:border-cyan-500/60 focus:outline-none"
                        />
                    </div>

                    {/* Error Message & Success Message */}
                    {errorMsg && (
                        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300 text-center">
                            {errorMsg}
                        </div>
                    )}
                    {successMsg && (
                        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300 text-center">
                            {successMsg}
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex items-center justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSending}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/20 px-4 py-2 text-xs font-semibold text-cyan-300 ring-1 ring-cyan-500/50 transition hover:bg-cyan-500/30 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            {isSending ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                                <Send className="h-3.5 w-3.5" />
                            )}
                            Send Friend Request
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}