import { useEffect, useState } from 'react';
import {
  Clock,
  Loader2,
  Search,
  Send,
  ShieldPlus,
  UserCheck,
  X,
} from 'lucide-react';
import { dmService } from '../services/friends-dms.service';
import type { OperatorProfile } from '../types/friends-dms.types';
import UserAvatar from '@/components/ui/UserAvatar';

interface AddFriendModalProps {
  isOpen: boolean;
  currentUserId: string;
  existingFriendIds: Set<string>;
  pendingUserIds: Set<string>;
  onClose: () => void;
  onRequestSent: () => void;
}

export function AddFriendModal({
  isOpen,
  currentUserId,
  existingFriendIds,
  pendingUserIds,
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

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setInviteNote('');
      setResults([]);
      setSelectedUser(null);
      setErrorMsg(null);
      setSuccessMsg(null);
      return;
    }

    const trimmed = query.trim();
    if (!trimmed || selectedUser?.username === trimmed) {
      setResults([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      setErrorMsg(null);
      try {
        const users = await dmService.searchUser(trimmed);
        setResults(users.filter((u) => u.id !== currentUserId));
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Failed to search operators',
        );
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [query, isOpen, currentUserId, selectedUser]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || isSending) return;

    setIsSending(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await dmService.sendFriendRequest(selectedUser.id, inviteNote);
      setSuccessMsg(`Encrypted roster request sent to ${selectedUser.username}.`);
      onRequestSent();
      window.setTimeout(() => {
        onClose();
      }, 700);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to send friend request',
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-cyan-500/30 bg-[#0B1120] p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <ShieldPlus className="h-4 w-4 text-cyan-400" />
            <h3 className="text-sm font-semibold text-slate-100">
              Add Operator to Roster
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Search Username or Email
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (selectedUser) setSelectedUser(null);
                }}
                placeholder="Type operator handle..."
                className="w-full rounded-xl border border-slate-800 bg-[#080C14] py-2.5 pr-9 pl-9 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-500/50 focus:outline-none"
              />
              {isSearching && (
                <Loader2 className="absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 animate-spin text-cyan-400" />
              )}
            </div>

            {results.length > 0 && !selectedUser && (
              <div className="mt-2 max-h-44 divide-y divide-slate-800/80 overflow-y-auto rounded-xl border border-slate-800 bg-[#080C14]">
                {results.map((op) => {
                  const alreadyFriend = existingFriendIds.has(op.id);
                  const alreadyPending = pendingUserIds.has(op.id);
                  const disabled = alreadyFriend || alreadyPending;

                  return (
                    <button
                      key={op.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        setSelectedUser(op);
                        setQuery(op.username);
                        setResults([]);
                      }}
                      className="flex w-full items-center justify-between px-3 py-2.5 text-left text-xs transition hover:bg-[#131C31] disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      <div className="flex items-center gap-2.5">
                        <UserAvatar
                          operator={op}
                          size="sm"
                        />
                        <div>
                          <p className="font-medium text-slate-100">
                            {op.username}
                          </p>
                          {op.email && (
                            <p className="text-[11px] text-slate-500">
                              {op.email}
                            </p>
                          )}
                        </div>
                      </div>

                      {alreadyFriend ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-400">
                          <UserCheck className="h-3 w-3" /> CONNECTED
                        </span>
                      ) : alreadyPending ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-amber-400">
                          <Clock className="h-3 w-3" /> PENDING
                        </span>
                      ) : (
                        <span className="font-mono text-[10px] text-cyan-400">
                          SELECT
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {selectedUser && (
            <div className="flex items-center justify-between rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2.5">
              <div className="flex items-center gap-2.5">
                <UserAvatar
                  operator={selectedUser}
                  size="sm"
                />
                <div>
                  <p className="text-xs font-semibold text-slate-100">
                    {selectedUser.username}
                  </p>
                  <p className="font-mono text-[10px] text-cyan-300">
                    {selectedUser.bio ? selectedUser.bio : selectedUser.email ? selectedUser.email : 'No bio available'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedUser(null);
                  setQuery('');
                }}
                className="text-xs text-slate-400 hover:text-slate-200"
              >
                Change
              </button>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Invite Note (Optional)
            </label>
            <input
              type="text"
              maxLength={250}
              value={inviteNote}
              onChange={(e) => setInviteNote(e.target.value)}
              placeholder="e.g. Hey, let's coordinate on SOC triage..."
              className="w-full rounded-xl border border-slate-800 bg-[#080C14] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-500/50 focus:outline-none"
            />
          </div>

          {errorMsg && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {errorMsg}
            </p>
          )}
          {successMsg && (
            <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              {successMsg}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedUser || isSending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
            >
              {isSending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Send Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}