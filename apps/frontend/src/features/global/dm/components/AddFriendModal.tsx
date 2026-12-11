import { useId, useState } from 'react';
import {
  Clock,
  Loader2,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { dmService } from '../services/friends-dms.service';
import { USER_SEARCH_MIN_LENGTH, useUserSearch } from '../hooks/useUserSearch';
import type { OperatorProfile } from '../types/friends-dms.types';
import UserAvatar from '@/components/ui/UserAvatar';
import { showToast } from '@/components/ui/toast';

interface AddFriendModalProps {
  initialQuery?: string;
  initialUser?: OperatorProfile;
  currentUserId: string;
  existingFriendIds: Set<string>;
  pendingUserIds: Set<string>;
  onClose: () => void;
  onRequestSent: () => void;
}

export function AddFriendModal({
  initialQuery = '',
  initialUser,
  currentUserId,
  existingFriendIds,
  pendingUserIds,
  onClose,
  onRequestSent,
}: AddFriendModalProps) {
  const titleId = useId();
  const searchId = useId();
  const noteId = useId();
  const [query, setQuery] = useState(initialQuery);
  const [inviteNote, setInviteNote] = useState('');
  const [selectedUser, setSelectedUser] = useState<OperatorProfile | null>(initialUser ?? null);
  const [isSending, setIsSending] = useState(false);
  const { results, isSearching, error } = useUserSearch(selectedUser ? '' : query, currentUserId);
  const canSendRequest = selectedUser
    && !existingFriendIds.has(selectedUser.id)
    && !pendingUserIds.has(selectedUser.id)
    && !isSending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || !canSendRequest) return;

    setIsSending(true);
    try {
      await dmService.sendFriendRequest(selectedUser.id, inviteNote);
      showToast.success(`Friend request sent to ${selectedUser.username}.`);
      onRequestSent();
      onClose();
    } catch (err) {
      showToast.error(err instanceof Error ? err.message : 'Unable to send friend request.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose();
        }}
        className="max-h-[calc(100dvh-2rem)] w-full max-w-[480px] overflow-y-auto rounded-2xl border border-border bg-modal p-6 shadow-2xl"
      >
        <div className="mb-6 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 id={titleId} className="text-xl font-semibold text-text">
              Add User to Friends List
            </h3>
            <p className="mt-1 text-sm text-text-muted">
              Find a user and send them a friend request.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close add friend"
            onClick={onClose}
            className="shrink-0 rounded-lg p-2 text-text-muted transition hover:bg-white/[0.06] hover:text-text focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
          <div>
            <label htmlFor={searchId} className="mb-2 block text-sm font-medium text-text">
              Username or email
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-text-faint" />
              <input
                id={searchId}
                type="text"
                autoFocus
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (selectedUser) setSelectedUser(null);
                }}
                placeholder="Search users by email or username"
                className="w-full rounded-lg border border-border bg-input py-3 pr-10 pl-10 text-sm text-text outline-none transition placeholder:text-text-faint focus:border-primary"
              />
              {isSearching && (
                <Loader2 className="absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 motion-safe:animate-spin text-primary" />
              )}
            </div>

            {!selectedUser && query.trim().length >= USER_SEARCH_MIN_LENGTH && !isSearching && results.length === 0 && (
              <p role="status" className="mt-2 text-sm text-text-muted">{error?.message ?? 'No matching users.'}</p>
            )}

            {results.length > 0 && !selectedUser && (
              <div className="mt-2 max-h-44 divide-y divide-border overflow-y-auto rounded-lg border border-border bg-input">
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
                      }}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm transition hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <UserAvatar
                          operator={op}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-text">
                            {op.username}
                          </p>
                          {op.email && (
                            <p className="truncate text-xs text-text-muted">
                              {op.email}
                            </p>
                          )}
                        </div>
                      </div>

                      {alreadyFriend ? (
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-success">
                          <UserCheck className="h-3 w-3" /> Connected
                        </span>
                      ) : alreadyPending ? (
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-warning">
                          <Clock className="h-3 w-3" /> Pending
                        </span>
                      ) : (
                        <span className="shrink-0 text-xs font-medium text-primary-text">
                          Select
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {selectedUser && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/25 bg-primary/10 px-3 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <UserAvatar
                  operator={selectedUser}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-text">
                    {selectedUser.username}
                  </p>
                  <p className="truncate text-xs text-text-muted">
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
                className="shrink-0 rounded-sm text-sm text-text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-primary"
              >
                Change
              </button>
            </div>
          )}

          <div>
            <label htmlFor={noteId} className="mb-2 block text-sm font-medium text-text">
              Invite note
              <span className="ml-2 font-normal text-text-faint">(optional)</span>
            </label>
            <input
              id={noteId}
              type="text"
              maxLength={250}
              value={inviteNote}
              onChange={(e) => setInviteNote(e.target.value)}
              placeholder="e.g. Hey, let's coordinate on SOC triage..."
              className="w-full rounded-lg border border-border bg-input px-4 py-3 text-sm text-text outline-none transition placeholder:text-text-faint focus:border-primary"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-text-muted transition hover:bg-white/[0.05] hover:text-text focus-visible:outline-2 focus-visible:outline-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSendRequest}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-text transition hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSending && <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />}
              {isSending ? 'Sending…' : 'Send request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
