import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, Hash, Loader2, Plus, Users } from 'lucide-react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import Button from '@/components/ui/Button';
import { showToast } from '@/components/ui/toast';
import { dmService } from '@/features/global/dm/services/friends-dms.service';
import type { AppNotification } from '@/features/global/notifications/types/notification.types';
import { extractSenderUsernameFromNotification } from '@/features/global/notifications/utils/groupNotifications';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { useWorkspace } from '@/hooks/useWorkspace';
import { ApiError } from '@/lib/api';
import AddChannelModal from '../components/AddChannelModal';
import ChannelList from '../components/ChannelList';
import WorkspaceConversation from '../components/WorkspaceConversation';
import WorkspaceMemberList from '../components/WorkspaceMemberList';
import { getWorkspaceChannels, getWorkspaceChatMembers, markWorkspaceChannelRead } from '../services/chat.service';
import type { WorkspaceChannel, WorkspaceChatMember, WorkspaceChatMessage } from '../types/chat.types';

const EMPTY_WORKSPACE_MEMBERS: WorkspaceChatMember[] = [];

function isUnreadWorkspaceMessageFromMember(
  notification: AppNotification,
  workspaceId: string,
  member: WorkspaceChatMember,
): boolean {
  if (
    notification.isRead ||
    notification.type !== 'CHAT_MENTION' ||
    notification.workspaceId !== workspaceId
  ) {
    return false;
  }

  const senderId = notification.senderId ?? notification.sender?.id;
  if (senderId) return senderId === member.id;

  const senderUsername = extractSenderUsernameFromNotification(notification);
  return senderUsername?.trim().toLowerCase() === member.username.trim().toLowerCase();
}

function SOCChatPage() {
  const workspace = useWorkspace();
  const { id: workspaceId, name } = workspace;
  const currentRole = workspace.members[0]?.role;
  const canCreateChannels = currentRole === 'OWNER' || currentRole === 'SOC_ADMIN';
  const { user } = useAuth();
  const {
    socket,
    isConnected,
    onlineUsers,
    checkOnlineUsers,
    notifications,
    markNotificationAsRead,
  } = useSocket();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedChannelId, setSelectedChannelId] = useState<string | undefined>(
    () => searchParams.get('channelId') ?? undefined,
  );
  const [membersOpen, setMembersOpen] = useState(false);
  const [isAddChannelOpen, setIsAddChannelOpen] = useState(false);
  const membersPanelId = useId();
  const membersToggle = useRef<HTMLButtonElement>(null);
  const refetchedChannelTargets = useRef(new Set<string>());
  const seenWorkspaceMessageIds = useRef(new Set<string>());
  const channelUnreadRefreshTimer = useRef<number | undefined>(undefined);
  const channelsQuery = useQuery({
    queryKey: ['workspace-chat-channels', user?.id, workspaceId],
    queryFn: ({ signal }) => getWorkspaceChannels(workspaceId, signal),
    retry: false,
  });
  const membersQuery = useQuery({
    queryKey: ['workspace-chat-members', user?.id, workspaceId],
    queryFn: ({ signal }) => getWorkspaceChatMembers(workspaceId, signal),
    retry: false,
  });
  const memberId = searchParams.get('memberId');
  const memberUsername = searchParams.get('memberUsername');
  const requestedChannelId = searchParams.get('channelId');
  const wantsDm = Boolean(memberId || memberUsername);
  const workspaceMembers = membersQuery.data?.members ?? EMPTY_WORKSPACE_MEMBERS;
  const member = workspaceMembers.find((teammate) => (
    memberId ? teammate.id === memberId : teammate.username === memberUsername
  ));
  const selectedMemberId = member?.id;

  useEffect(() => {
    if (requestedChannelId) setSelectedChannelId(requestedChannelId);
  }, [requestedChannelId]);

  useEffect(() => {
    if (!requestedChannelId || !channelsQuery.isSuccess || !channelsQuery.data) return;
    if (channelsQuery.data.channels.some(({ id }) => id === requestedChannelId)) {
      refetchedChannelTargets.current.delete(requestedChannelId);
      return;
    }
    if (channelsQuery.isFetching || refetchedChannelTargets.current.has(requestedChannelId)) return;

    refetchedChannelTargets.current.add(requestedChannelId);
    void channelsQuery.refetch();
  }, [requestedChannelId, channelsQuery.isSuccess, channelsQuery.isFetching, channelsQuery.data, channelsQuery.refetch]);

  useEffect(() => {
    if (!socket) return;
    const onChannelCreated = (event: { workspaceId: string }) => {
      if (event.workspaceId === workspaceId) void channelsQuery.refetch();
    };
    socket.on('channel.created', onChannelCreated);
    return () => socket.off('channel.created', onChannelCreated);
  }, [socket, workspaceId, channelsQuery.refetch]);

  const updateChannelUnreadCount = useCallback((channelId: string, unreadCount: number) => {
    const queryKey = ['workspace-chat-channels', user?.id, workspaceId];
    void queryClient.cancelQueries({ queryKey, exact: true });
    queryClient.setQueryData<{ channels: WorkspaceChannel[] }>(
      queryKey,
      (current) => current && ({
        ...current,
        channels: current.channels.map((channel) => (
          channel.id === channelId ? { ...channel, unreadCount } : channel
        )),
      }),
    );
  }, [queryClient, user?.id, workspaceId]);

  const markChannelReadThrough = useCallback(async (channelId: string, messageId: string) => {
    try {
      const result = await markWorkspaceChannelRead(channelId, messageId);
      updateChannelUnreadCount(channelId, result.unreadCount);
    } catch (error) {
      showToast.error('Could not sync this channel’s read status.', `workspace-channel-read-${channelId}`);
      throw error;
    }
  }, [updateChannelUnreadCount]);

  useEffect(() => {
    if (!socket || !user?.id) return;

    const scheduleUnreadRefresh = () => {
      if (channelUnreadRefreshTimer.current !== undefined) {
        window.clearTimeout(channelUnreadRefreshTimer.current);
      }
      channelUnreadRefreshTimer.current = window.setTimeout(() => {
        channelUnreadRefreshTimer.current = undefined;
        void channelsQuery.refetch();
      }, 180);
    };

    const onMessageSent = (message: WorkspaceChatMessage) => {
      const queryKey = ['workspace-chat-channels', user.id, workspaceId];
      const cached = queryClient.getQueryData<{ channels: WorkspaceChannel[] }>(
        queryKey,
      );
      if (!cached) {
        scheduleUnreadRefresh();
        return;
      }
      if (!cached.channels.some(({ id }) => id === message.channelId)) return;
      if (message.senderId === user.id || seenWorkspaceMessageIds.current.has(message.id)) return;

      seenWorkspaceMessageIds.current.add(message.id);
      if (seenWorkspaceMessageIds.current.size > 2000) {
        const oldestId = seenWorkspaceMessageIds.current.values().next().value;
        if (oldestId) seenWorkspaceMessageIds.current.delete(oldestId);
      }

      void queryClient.cancelQueries({ queryKey, exact: true });
      queryClient.setQueryData<{ channels: WorkspaceChannel[] }>(
        queryKey,
        (current) => current && ({
          ...current,
          channels: current.channels.map((channel) => (
            channel.id === message.channelId
              ? { ...channel, unreadCount: (channel.unreadCount ?? 0) + 1 }
              : channel
          )),
        }),
      );
      scheduleUnreadRefresh();
    };
    const onChannelRead = (event: {
      workspaceId: string;
      channelId: string;
      unreadCount: number;
    }) => {
      if (event.workspaceId === workspaceId) {
        updateChannelUnreadCount(event.channelId, event.unreadCount);
      }
    };

    socket.on('message.sent', onMessageSent);
    socket.on('channel.read', onChannelRead);
    return () => {
      socket.off('message.sent', onMessageSent);
      socket.off('channel.read', onChannelRead);
      if (channelUnreadRefreshTimer.current !== undefined) {
        window.clearTimeout(channelUnreadRefreshTimer.current);
        channelUnreadRefreshTimer.current = undefined;
      }
    };
  }, [socket, queryClient, user?.id, workspaceId, updateChannelUnreadCount, channelsQuery.refetch]);
  const unreadCountsByMemberId = useMemo(() => {
    const counts: Record<string, number> = {};

    for (const notification of notifications) {
      const sender = workspaceMembers.find((candidate) => (
        isUnreadWorkspaceMessageFromMember(notification, workspaceId, candidate)
      ));
      if (sender) counts[sender.id] = (counts[sender.id] ?? 0) + 1;
    }

    if (memberId) counts[memberId] = 0;
    return counts;
  }, [notifications, workspaceId, workspaceMembers, memberId]);

  const markMemberMessagesAsRead = useCallback((targetMemberId: string) => {
    const targetMember = workspaceMembers.find(({ id }) => id === targetMemberId);
    if (!targetMember) return;

    const unreadMessages = notifications.filter((notification) => (
      isUnreadWorkspaceMessageFromMember(notification, workspaceId, targetMember)
    ));

    if (unreadMessages.length > 0) {
      void Promise.allSettled(
        unreadMessages.map(({ id }) => markNotificationAsRead(id)),
      );
    }
  }, [notifications, workspaceId, workspaceMembers, markNotificationAsRead]);

  useEffect(() => {
    if (selectedMemberId) markMemberMessagesAsRead(selectedMemberId);
  }, [selectedMemberId, markMemberMessagesAsRead]);

  const dmQuery = useQuery({
    queryKey: ['workspace-chat-dm', user?.id, workspaceId, member?.id],
    queryFn: member ? async ({ signal }) => {
      const session = await dmService.openWorkspaceDmChannel(member.id, workspaceId, signal);
      if (!session.channelId) throw new Error('Could not open the direct message.');
      return session.channelId;
    } : skipToken,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const { data: roster, refetch: refetchMembers } = membersQuery;
  useEffect(() => {
    function onMembershipChange(event: Event) {
      const update = (event as CustomEvent<{
        workspaceId: string;
        targetUserId: string;
        action: string;
        member?: { status?: string };
      }>).detail;
      if (update?.workspaceId !== workspaceId) return;
      if (update.targetUserId === user?.id && (update.action === 'removed' || update.member?.status === 'DISABLED')) {
        showToast.error('You no longer have access to this workspace.', `workspace-access-${workspaceId}`);
        void navigate('/workspaces', { replace: true });
        return;
      }
      void refetchMembers();
    }

    window.addEventListener('defendsoc:workspace-members-updated', onMembershipChange);
    return () => window.removeEventListener('defendsoc:workspace-members-updated', onMembershipChange);
  }, [workspaceId, user?.id, navigate, refetchMembers]);

  useEffect(() => {
    const onConnect = () => {
      void refetchMembers();
      void channelsQuery.refetch();
    };
    socket?.on('connect', onConnect);
    return () => { socket?.off('connect', onConnect); };
  }, [socket, refetchMembers, channelsQuery.refetch]);

  useEffect(() => {
    if (isConnected && roster) checkOnlineUsers(roster.members.map(({ id }) => id));
  }, [checkOnlineUsers, isConnected, roster]);

  const { error: channelsError, errorUpdatedAt: channelsErrorAt } = channelsQuery;
  const { error: membersError, errorUpdatedAt: membersErrorAt } = membersQuery;
  const { error: dmError, errorUpdatedAt: dmErrorAt } = dmQuery;
  const accessDenied = [channelsError, membersError].some((error) => error instanceof ApiError && error.status === 403);
  useEffect(() => {
    if (accessDenied) {
      showToast.error('You no longer have access to this workspace.', `workspace-access-${workspaceId}`);
      return;
    }
    if (channelsError) showToast.error(channelsError.message, `workspace-channels-${workspaceId}`);
    if (membersError) showToast.error(membersError.message, `workspace-chat-members-${workspaceId}`);
    if (dmError) showToast.error(dmError.message, `workspace-chat-dm-${workspaceId}`);
  }, [accessDenied, channelsError, channelsErrorAt, membersError, membersErrorAt, dmError, dmErrorAt, workspaceId]);

  useEffect(() => {
    if (!wantsDm || !membersQuery.isSuccess || member) return;
    showToast.error('This teammate is no longer available in the workspace.', `workspace-chat-member-unavailable-${workspaceId}`);
    setSearchParams((current) => {
      const params = new URLSearchParams(current);
      params.delete('memberId');
      params.delete('memberUsername');
      return params;
    }, { replace: true });
  }, [wantsDm, membersQuery.isSuccess, member, setSearchParams, workspaceId]);

  if (accessDenied) return <Navigate to="/workspaces" replace />;

  function selectConversation(channelId?: string, teammateId?: string) {
    if (channelId) {
      setSelectedChannelId(channelId);
      setMembersOpen(false);
      setSearchParams((current) => {
        const params = new URLSearchParams(current);
        params.delete('memberId');
        params.delete('memberUsername');
        params.set('channelId', channelId);
        return params;
      });
      return;
    }
    if (!teammateId) return;
    markMemberMessagesAsRead(teammateId);
    if (membersOpen) membersToggle.current?.focus();
    setMembersOpen(false);
    if (teammateId === memberId) return;
    setSearchParams((current) => {
      const params = new URLSearchParams(current);
      params.delete('memberUsername');
      params.delete('channelId');
      params.set('memberId', teammateId);
      return params;
    });
  }

  function handleChannelCreated(channel: { id: string; name: string | null }) {
    queryClient.setQueryData<{ channels: { id: string; name: string | null }[] }>(
      ['workspace-chat-channels', user?.id, workspaceId],
      (current) => ({
        channels: [...(current?.channels ?? []).filter(({ id }) => id !== channel.id), channel]
          .sort((left, right) => (left.name ?? '').localeCompare(right.name ?? '')),
      }),
    );
    setSelectedChannelId(channel.id);
    setSearchParams((current) => {
      const params = new URLSearchParams(current);
      params.delete('memberId');
      params.delete('memberUsername');
      params.set('channelId', channel.id);
      return params;
    });
  }

  const channels = channelsQuery.data?.channels ?? [];
  const publicChannel = channels.find(({ id }) => id === selectedChannelId)
    ?? channels.find(({ name }) => name === 'general-ops')
    ?? channels[0];
  const channel = wantsDm ? dmQuery.data && { id: dmQuery.data, name: null } : publicChannel;
  const conversationQuery = wantsDm ? (member ? dmQuery : membersQuery) : channelsQuery;
  const loadingLabel = wantsDm ? 'Opening direct message…' : 'Loading workspace channels…';

  return (
    <div className="grid min-h-0 min-w-0 flex-1 grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-2xl border border-border bg-card shadow-xl shadow-page/40 md:grid-cols-[18rem_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)] xl:grid-cols-[18rem_minmax(0,1fr)]">
      <h1 className="sr-only">{name} SOC Chat</h1>
      <aside aria-label="Chat navigation" className="flex min-h-0 min-w-0 flex-col border-b border-border bg-[#0B1120] md:border-r md:border-b-0 md:pt-4">
        <div className="flex min-h-0 items-center gap-2 px-2.5 py-2 md:contents">
          <ChannelList
            channels={channels}
            selectedId={wantsDm ? undefined : publicChannel?.id}
            onSelect={(id) => selectConversation(id)}
            canCreateChannels={canCreateChannels}
            onCreateChannel={() => setIsAddChannelOpen(true)}
          />
          {canCreateChannels && (
            <button
              type="button"
              onClick={() => setIsAddChannelOpen(true)}
              title="Add channel"
              aria-label="Add channel"
              className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-card text-slate-400 transition hover:border-cyan-500/30 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cyan-400 md:hidden"
            >
              <Plus size={16} aria-hidden="true" />
            </button>
          )}
          <button
            ref={membersToggle}
            type="button"
            aria-expanded={membersOpen}
            aria-controls={membersPanelId}
            onClick={() => setMembersOpen((open) => !open)}
            className="ml-auto flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-text transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary aria-expanded:border-primary/35 aria-expanded:bg-primary/10 md:hidden"
          >
            <Users size={15} aria-hidden="true" />
            Members
            <ChevronDown size={13} className={membersOpen ? 'rotate-180' : undefined} aria-hidden="true" />
          </button>
        </div>
        <div id={membersPanelId} className={`${membersOpen ? 'flex' : 'hidden'} max-h-[min(32dvh,19rem)] min-h-0 flex-1 flex-col border-t border-white/[0.06] pt-3 md:flex md:max-h-none md:pt-4`}>
          <WorkspaceMemberList
            members={roster?.members ?? []}
            selectedId={member?.id}
            unreadCountsByMemberId={unreadCountsByMemberId}
            onlineUsers={onlineUsers}
            presenceAvailable={isConnected}
            isLoading={membersQuery.isPending}
            isFetching={membersQuery.isFetching}
            hasError={membersQuery.isError}
            onRetry={() => { void refetchMembers(); }}
            onSelect={(id) => selectConversation(undefined, id)}
          />
        </div>
      </aside>

      {channel ? (
        <WorkspaceConversation
          key={channel.id}
          channel={channel}
          userId={user?.id}
          member={member}
          workspaceName={name}
          onlineUsers={onlineUsers}
          onReadThrough={markChannelReadThrough}
        />
      ) : (
        <div className="grid min-h-0 place-content-center justify-items-center gap-3 bg-page p-4 text-center">
          {conversationQuery.isPending && (
            <p role="status" className="flex items-center gap-2 text-sm text-text-muted">
              <Loader2 size={16} className="text-primary motion-safe:animate-spin" aria-hidden="true" />
              {loadingLabel}
            </p>
          )}
          {conversationQuery.isError && (
            <Button variant="secondary" disabled={conversationQuery.isFetching} onClick={() => { void conversationQuery.refetch(); }}>
              {conversationQuery.isFetching ? 'Retrying…' : wantsDm ? 'Retry opening conversation' : 'Retry loading channels'}
            </Button>
          )}
          {!wantsDm && !conversationQuery.isPending && !conversationQuery.isError && (
            <>
              <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary-text">
                <Hash size={19} aria-hidden="true" />
              </span>
              <p className="text-sm text-text-muted">No public channels are available.</p>
            </>
          )}
        </div>
      )}
      {canCreateChannels && isAddChannelOpen && (
        <AddChannelModal
          workspaceId={workspaceId}
          onClose={() => setIsAddChannelOpen(false)}
          onCreated={handleChannelCreated}
        />
      )}
    </div>
  );
}

export default SOCChatPage;
