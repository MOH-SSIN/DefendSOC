import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Check, Clock3, MessageSquare, Pencil, UserRoundMinus, UserRoundPlus, X } from 'lucide-react';
import Button from '@/components/ui/Button';
import UserAvatar from '@/components/ui/UserAvatar';
import WorkspaceRoleBadge from '@/features/workspace/components/WorkspaceRoleBadge';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { useFriendshipActions } from '../dm/hooks/useFriendshipActions';
import { dmService } from '../dm/services/friends-dms.service';
import type { OperatorProfile } from '../dm/types/friends-dms.types';
import type { WorkspaceRole } from '../workspaces/types/workspace.types';

export interface ProfileTarget {
  profile: Pick<OperatorProfile, 'id' | 'username'>;
  workspace?: { name: string; role?: WorkspaceRole };
}

export default function UserProfileDrawer({ profile: target, workspace, onClose }: ProfileTarget & { onClose: () => void }) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isConnected, onlineUsers, checkOnlineUsers } = useSocket();
  const isSelf = target.id === user?.id;
  const query = useQuery({
    queryKey: ['directory-profile', user?.id, target.id],
    queryFn: ({ signal }) => dmService.getUserProfile(target.id, signal),
    enabled: !isSelf,
    retry: false,
  });
  const profile = isSelf ? user : query.data;
  const friendship = useFriendshipActions(user?.id, !isSelf);
  const { friend, request, incoming, label } = friendship.getFriendship(target.id);
  const FriendIcon = friend ? UserRoundMinus : incoming ? Check : request ? Clock3 : UserRoundPlus;
  const online = isConnected && (isSelf || onlineUsers.has(target.id));

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    if (isConnected && !isSelf) checkOnlineUsers([target.id]);
  }, [checkOnlineUsers, isConnected, isSelf, target.id]);

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 text-text open:flex open:justify-end backdrop:bg-page/55 backdrop:backdrop-blur-sm"
    >
      <div className="flex h-full w-full max-w-[26rem] flex-col border-l border-border bg-card shadow-2xl shadow-black/40">
        <header className="flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-border px-5 sm:px-6">
          <h2 id={titleId} className="truncate text-sm font-semibold text-text">{profile?.username ?? target.username} Profile</h2>
          <button type="button" aria-label="Close profile" onClick={onClose} className="grid size-9 shrink-0 place-items-center rounded-lg text-text-muted hover:bg-white/5 hover:text-text focus-visible:outline-2 focus-visible:outline-primary">
            <X size={17} aria-hidden="true" />
          </button>
        </header>

        {!profile ? (
          <div className="p-6 text-sm text-text-muted">
            {query.isError ? (
              <>
                <p role="alert">{query.error.message || 'Could not load this profile.'}</p>
                <Button variant="secondary" onClick={() => void query.refetch()} className="mt-3">Retry</Button>
              </>
            ) : <p role="status">Loading profile…</p>}
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <div className="flex items-center gap-4 border-b border-border bg-linear-to-b from-primary/8 to-transparent px-5 py-6 sm:px-6">
                <UserAvatar operator={profile} size="lg" />
                <div className="min-w-0">
                  <p className="text-xl font-semibold tracking-tight [overflow-wrap:anywhere]">{profile.username}</p>
                  <p className="mt-1 text-sm text-text-muted [overflow-wrap:anywhere]">{profile.email}</p>
                  <span className="mt-2 inline-flex items-center gap-1.5 text-xs text-text-muted">
                    <span aria-hidden="true" className={`size-2 rounded-full ${online ? 'bg-success' : 'bg-text-faint'}`} />
                    {isConnected ? (online ? 'Online' : 'Offline') : 'Presence unavailable'}
                  </span>
                </div>
              </div>
              <section className="px-5 py-5 sm:px-6">
                <h3 className="text-sm font-semibold text-text-secondary">About</h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-text-muted [overflow-wrap:anywhere]">{profile.bio?.trim() || 'No bio yet.'}</p>
              </section>
              {workspace && (
                <section className="mx-5 border-t border-border py-5 sm:mx-6">
                  <h3 className="text-sm font-semibold text-text-secondary">Workspace</h3>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-text-muted">
                    <span className="[overflow-wrap:anywhere]">{workspace.name}</span>
                    {workspace.role && <WorkspaceRoleBadge role={workspace.role} />}
                  </div>
                </section>
              )}
            </div>
            <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              {isSelf ? (
                <Link to="/account" onClick={onClose} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary-hover px-4 text-sm font-semibold text-white">
                  <Pencil size={15} aria-hidden="true" /> Edit my profile
                </Link>
              ) : friendship.friendshipStatus === 'loading' ? (
                <p role="status" className="text-xs text-text-muted">Loading friendship…</p>
              ) : friendship.friendshipStatus === 'error' ? (
                <Button variant="secondary" onClick={() => void friendship.retryFriendships()}>Retry loading friendship</Button>
              ) : (
                <>
                  {friend && (
                    <Button variant="primary" className="flex-1" disabled={friendship.actionsDisabled} onClick={() => {
                      onClose();
                      navigate(`/friends-dms?friendId=${encodeURIComponent(profile.id)}`);
                    }}>
                      <MessageSquare size={15} aria-hidden="true" /> Message
                    </Button>
                  )}
                  <Button
                    variant={friend || (request && !incoming) ? 'secondary' : 'primary'}
                    disabled={friendship.actionsDisabled}
                    aria-busy={friendship.pendingActionId === target.id}
                    onClick={() => void friendship.updateFriendship(profile)}
                    className="flex-1"
                  >
                    <FriendIcon size={15} aria-hidden="true" /> {label}
                  </Button>
                </>
              )}
            </footer>
          </>
        )}
      </div>
    </dialog>,
    document.body,
  );
}
