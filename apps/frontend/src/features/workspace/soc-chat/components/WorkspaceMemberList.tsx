import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Clock3, Loader2, MessageSquare, MoreHorizontal, UserRound, UserRoundMinus, UserRoundPlus, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Button from '@/components/ui/Button';
import SearchBar from '@/components/ui/SearchBar';
import UserAvatar from '@/components/ui/UserAvatar';
import { showToast } from '@/components/ui/toast';
import { dmService } from '@/features/global/dm/services/friends-dms.service';
import type { FriendEntry, FriendshipRecord } from '@/features/global/dm/types/friends-dms.types';
import { useAuth } from '@/hooks/useAuth';
import WorkspaceRoleBadge from '@/features/workspace/components/WorkspaceRoleBadge';
import type { WorkspaceChatMember } from '../types/chat.types';

const roleMarkers: Record<WorkspaceChatMember['role'], { label: string; ringClass: string }> = {
  OWNER: { label: 'Owner', ringClass: 'ring-role-owner' },
  SOC_ADMIN: { label: 'SOC Admin', ringClass: 'ring-role-admin' },
  ANALYST: { label: 'Analyst', ringClass: 'ring-role-analyst' },
};

export default function WorkspaceMemberList({
  members,
  selectedId,
  unreadCountsByMemberId,
  onlineUsers,
  presenceAvailable,
  isLoading,
  isFetching,
  hasError,
  onRetry,
  onSelect,
}: {
  members: WorkspaceChatMember[];
  selectedId?: string;
  unreadCountsByMemberId: Record<string, number>;
  onlineUsers: Set<string>;
  presenceAvailable: boolean;
  isLoading: boolean;
  isFetching: boolean;
  hasError: boolean;
  onRetry: () => void;
  onSelect: (id: string) => void;
}) {
  type MenuPosition = { top: number; left: number; placement: 'below' | 'above' };
  const [search, setSearch] = useState('');
  const [openMenuUserId, setOpenMenuUserId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null);
  const [profileMember, setProfileMember] = useState<WorkspaceChatMember>();
  const [pendingActionId, setPendingActionId] = useState<string>();
  const menuRef = useRef<HTMLDivElement>(null);
  const actionWrapperRefs = useRef(new Map<string, HTMLDivElement>());
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const term = search.trim().toLowerCase();

  const friendshipQuery = useQuery({
    queryKey: ['workspace-chat-friendships', user?.id],
    queryFn: async () => {
      if (!user?.id) return { friends: [] as FriendEntry[], requests: [] as FriendshipRecord[] };
      const [friends, requests] = await Promise.all([
        dmService.getAcceptedFriends(user.id),
        dmService.getPendingRequests(),
      ]);
      return { friends, requests };
    },
    enabled: Boolean(user?.id),
    staleTime: 30_000,
  });

  useEffect(() => {
    const refreshFriendships = () => {
      void queryClient.invalidateQueries({ queryKey: ['workspace-chat-friendships', user?.id] });
    };
    window.addEventListener('defendsoc:friends-updated', refreshFriendships);
    return () => window.removeEventListener('defendsoc:friends-updated', refreshFriendships);
  }, [queryClient, user?.id]);

  useEffect(() => {
    if (!openMenuUserId && !profileMember) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenuUserId(null);
        setMenuPosition(null);
        setProfileMember(undefined);
      }
    };
    const closeOnOutsideMouseDown = (event: MouseEvent) => {
      const openMenuWrapper = openMenuUserId
        ? actionWrapperRefs.current.get(openMenuUserId)
        : undefined;
      const clickedMenu = event.target instanceof Node && menuRef.current?.contains(event.target);
      if (event.target instanceof Node && !openMenuWrapper?.contains(event.target) && !clickedMenu) {
        setOpenMenuUserId(null);
        setMenuPosition(null);
      }
    };
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('mousedown', closeOnOutsideMouseDown);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('mousedown', closeOnOutsideMouseDown);
    };
  }, [openMenuUserId, profileMember]);

  const visibleMembers = members
    .filter(({ username }) => username.toLowerCase().includes(term))
    .sort((a, b) => {
      const onlineDifference = Number(presenceAvailable && onlineUsers.has(b.id))
        - Number(presenceAvailable && onlineUsers.has(a.id));
      return onlineDifference || a.username.localeCompare(b.username);
    });
  const onlineCount = members.filter(({ id }) => presenceAvailable && onlineUsers.has(id)).length;

  async function handleFriendAction(member: WorkspaceChatMember) {
    if (!user?.id || pendingActionId) return;
    setPendingActionId(member.id);

    const friend = friendshipQuery.data?.friends.find((entry) => entry.friend.id === member.id);
    const request = friendshipQuery.data?.requests.find((item) => (
      item.senderId === member.id || item.receiverId === member.id
    ));

    try {
      if (friend?.friendshipId) {
        await dmService.cancelOrRemoveFriendship(friend.friendshipId);
        showToast.success(`Removed ${member.username} from your friends.`);
      } else if (request?.senderId === member.id) {
        await dmService.respondToFriendRequest({ senderId: member.id, status: 'ACCEPTED' });
        showToast.success(`You are now friends with ${member.username}.`);
      } else if (request?.senderId === user.id) {
        await dmService.cancelOrRemoveFriendship(request.id);
        showToast.success(`Cancelled the friend request to ${member.username}.`);
      } else {
        await dmService.sendFriendRequest(member.id);
        showToast.success(`Friend request sent to ${member.username}.`);
      }

      await queryClient.invalidateQueries({ queryKey: ['workspace-chat-friendships', user.id] });
      window.dispatchEvent(new Event('defendsoc:friends-updated'));
      setOpenMenuUserId(null);
      setMenuPosition(null);
    } catch (error) {
      showToast.error(error instanceof Error ? error.message : 'Could not update this friendship.');
    } finally {
      setPendingActionId(undefined);
    }
  }

  function toggleMemberMenu(memberId: string, isCurrentUser: boolean) {
    if (openMenuUserId === memberId) {
      setOpenMenuUserId(null);
      setMenuPosition(null);
      return;
    }

    const wrapper = actionWrapperRefs.current.get(memberId);
    if (wrapper) {
      const wrapperBounds = wrapper.getBoundingClientRect();
      const menuWidth = 208;
      const estimatedMenuHeight = isCurrentUser ? 52 : 124;
      const viewportPadding = 8;
      const gap = 6;
      const spaceBelow = window.innerHeight - wrapperBounds.bottom - gap - viewportPadding;
      const spaceAbove = wrapperBounds.top - gap - viewportPadding;
      const placement = spaceBelow >= estimatedMenuHeight || spaceBelow >= spaceAbove ? 'below' : 'above';
      const top = placement === 'below'
        ? Math.min(wrapperBounds.bottom + gap, window.innerHeight - estimatedMenuHeight - viewportPadding)
        : Math.max(viewportPadding, wrapperBounds.top - estimatedMenuHeight - gap);
      const left = Math.min(
        Math.max(viewportPadding, wrapperBounds.right - menuWidth),
        window.innerWidth - menuWidth - viewportPadding,
      );
      setMenuPosition({ top, left, placement });
    } else {
      setMenuPosition(null);
    }

    setOpenMenuUserId(memberId);
  }

  return (
    <section aria-label="Workspace members" className="flex min-h-0 flex-1 flex-col px-3 pb-3">
      <div className="flex items-center justify-between px-2 pb-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Members</h2>
        <span className={`text-[11px] font-medium tabular-nums ${presenceAvailable ? 'text-emerald-400' : 'text-slate-500'}`} aria-label={presenceAvailable ? `${onlineCount} members online` : 'Presence unavailable'}>
          {presenceAvailable ? `${onlineCount} online` : 'Presence unavailable'}
        </span>
      </div>

      {members.length > 0 && (
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Find a teammate"
          compact
          className="mb-2 shrink-0"
        />
      )}

      {isLoading && (
        <p role="status" className="flex items-center gap-2 px-1 py-2 text-sm text-text-muted">
          <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />
          Loading members…
        </p>
      )}
      {hasError && (
        <Button variant="secondary" disabled={isFetching} onClick={onRetry} className="mb-2 w-full text-xs">
          {isFetching ? 'Loading members…' : 'Retry loading members'}
        </Button>
      )}
      {!isLoading && !hasError && visibleMembers.length === 0 && (
        <p className="px-1 py-2 text-sm text-text-muted">
          {term ? 'No matching teammates.' : 'No other active members yet.'}
        </p>
      )}

      <ul className="min-h-0 space-y-0.5 overflow-y-auto overscroll-contain px-1 py-1">
        {visibleMembers.map((member) => {
          const online = presenceAvailable && onlineUsers.has(member.id);
          const roleMarker = roleMarkers[member.role];
          const selected = selectedId === member.id;
          const unreadCount = selected ? 0 : unreadCountsByMemberId[member.id] ?? 0;
          const acceptedFriend = friendshipQuery.data?.friends.find((entry) => entry.friend.id === member.id);
          const pendingRequest = friendshipQuery.data?.requests.find((item) => (
            item.senderId === member.id || item.receiverId === member.id
          ));
          const requestIncoming = pendingRequest?.senderId === member.id;
          const isCurrentUser = member.id === user?.id;
          const friendActionLabel = acceptedFriend
            ? 'Remove friend'
            : pendingRequest
              ? requestIncoming ? 'Accept friend request' : 'Cancel friend request'
              : 'Add friend';
          const menuId = `workspace-member-actions-${member.id}`;

          return (
            <li
              key={member.id}
              data-selected={selected}
              data-menu-open={openMenuUserId === member.id}
              className="group/member rounded-xl"
            >
              <div className={`flex h-10 min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 transition-colors ${
                selected
                  ? 'bg-cyan-500/[0.12]'
                  : 'hover:bg-white/[0.04]'
              }`}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setOpenMenuUserId(null);
                    setMenuPosition(null);
                    onSelect(member.id);
                  }}
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
                >
                  <span
                    title={`${roleMarker.label} role`}
                    className={`relative shrink-0 rounded-full ring-2 ${roleMarker.ringClass}`}
                  >
                    <UserAvatar operator={member} size="xs" />
                    <span
                      role="img"
                      aria-label={online ? 'Online' : 'Offline'}
                      title={online ? 'Online' : 'Offline'}
                      className={`absolute right-0 bottom-0 size-2.5 rounded-full ring-2 ring-[#0B1120] ${online ? 'bg-emerald-400' : 'bg-slate-600'}`}
                    />
                  </span>
                  <span className="min-w-[10ch] flex-1 truncate text-[13px] font-medium text-slate-200" title={member.username}>
                    {member.username}
                  </span>
                </button>

                <div
                  ref={(node) => {
                    if (node) actionWrapperRefs.current.set(member.id, node);
                    else actionWrapperRefs.current.delete(member.id);
                  }}
                  className="relative ml-auto size-7 shrink-0"
                >
                  {unreadCount > 0 && (
                    <span
                      className="member-unread-count absolute top-1/2 left-1/2 inline-flex h-5 min-w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-md border border-cyan-500/25 bg-cyan-500/10 px-1 font-mono text-[10px] font-semibold tabular-nums text-cyan-300 transition-opacity"
                      aria-label={`${unreadCount} unread messages`}
                      title={`${unreadCount} unread messages`}
                    >
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}

                  <button
                    type="button"
                    aria-label={`Actions for ${member.username}`}
                    aria-expanded={openMenuUserId === member.id}
                    aria-haspopup="menu"
                    aria-controls={menuId}
                    onClick={() => toggleMemberMenu(member.id, isCurrentUser)}
                    className={`member-actions-trigger absolute inset-0 grid size-7 place-items-center rounded-lg text-text-muted transition hover:bg-white/[0.06] hover:text-slate-200 focus-visible:outline-2 focus-visible:outline-cyan-400 ${openMenuUserId === member.id ? 'bg-white/[0.06] text-slate-100' : ''}`}
                  >
                    <MoreHorizontal size={17} aria-hidden="true" />
                  </button>

                  {openMenuUserId === member.id && menuPosition && createPortal(
                    <div
                      ref={menuRef}
                      id={menuId}
                      role="menu"
                      aria-label={`${member.username} actions`}
                      data-placement={menuPosition.placement}
                      style={{ top: menuPosition.top, left: menuPosition.left }}
                      className="fixed z-[60] grid w-52 min-w-[200px] max-w-[calc(100vw-1rem)] gap-1 rounded-xl border border-border bg-card p-1.5 shadow-lg shadow-black/25"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOpenMenuUserId(null);
                          setMenuPosition(null);
                          setProfileMember(member);
                        }}
                        className="flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-left text-xs font-medium text-text-muted transition hover:bg-white/[0.05] hover:text-text focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <UserRound size={14} aria-hidden="true" />
                        View profile
                      </button>
                      {!isCurrentUser && (
                        <>
                          <button
                            type="button"
                            role="menuitem"
                            disabled={friendshipQuery.isPending || friendshipQuery.isError || pendingActionId === member.id}
                            onClick={() => {
                              setOpenMenuUserId(null);
                              setMenuPosition(null);
                              void handleFriendAction(member);
                            }}
                            className="flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-left text-xs font-medium text-text-muted transition hover:bg-white/[0.05] hover:text-text focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {pendingActionId === member.id ? (
                              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                            ) : acceptedFriend ? (
                              <UserRoundMinus size={14} aria-hidden="true" />
                            ) : pendingRequest ? (
                              requestIncoming ? <Check size={14} aria-hidden="true" /> : <Clock3 size={14} aria-hidden="true" />
                            ) : (
                              <UserRoundPlus size={14} aria-hidden="true" />
                            )}
                            {friendActionLabel}
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            disabled={!acceptedFriend}
                            title={acceptedFriend ? 'Open your private chat outside this workspace' : 'Add this member as a friend to start a private chat'}
                            onClick={() => {
                              setOpenMenuUserId(null);
                              setMenuPosition(null);
                              if (acceptedFriend) navigate(`/friends-dms?friendId=${encodeURIComponent(member.id)}`);
                            }}
                            className="flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-left text-xs font-medium text-text-muted transition hover:bg-white/[0.05] hover:text-text focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <MessageSquare size={14} aria-hidden="true" />
                            Send private message
                          </button>
                        </>
                      )}
                    </div>,
                    document.body,
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {profileMember && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-page/75 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setProfileMember(undefined);
          }}
        >
          <section role="dialog" aria-modal="true" aria-labelledby="workspace-member-profile-title" className="w-full max-w-sm overflow-hidden rounded-2xl border border-border bg-card shadow-2xl shadow-black/50">
            <header className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 id="workspace-member-profile-title" className="text-base font-semibold text-text">Member profile</h2>
              <button type="button" onClick={() => setProfileMember(undefined)} className="grid size-8 place-items-center rounded-lg text-text-muted transition hover:bg-white/[0.05] hover:text-text focus-visible:outline-2 focus-visible:outline-primary" aria-label="Close profile">
                <X size={16} aria-hidden="true" />
              </button>
            </header>
            <div className="flex flex-col items-center px-6 py-7 text-center">
              <UserAvatar operator={profileMember} size="md" />
              <h3 className="mt-3 text-lg font-semibold text-text">{profileMember.username}</h3>
              <div className="mt-2"><WorkspaceRoleBadge role={profileMember.role} /></div>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-text-muted">
                {profileMember.bio?.trim() || 'No profile bio added.'}
              </p>
              <p className={`mt-4 flex items-center gap-2 text-sm ${presenceAvailable && onlineUsers.has(profileMember.id) ? 'text-success' : 'text-text-muted'}`}>
                <span className={`size-2 rounded-full ${presenceAvailable && onlineUsers.has(profileMember.id) ? 'bg-success' : 'bg-text-faint'}`} aria-hidden="true" />
                {presenceAvailable && onlineUsers.has(profileMember.id) ? 'Online' : 'Offline'}
              </p>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
