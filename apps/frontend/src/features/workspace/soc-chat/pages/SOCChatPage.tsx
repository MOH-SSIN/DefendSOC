import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, Hash, Loader2, Plus, Users } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { showToast } from '@/components/ui/toast';
import { dmService } from '@/features/global/dm/services/friends-dms.service';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { useWorkspace } from '@/hooks/useWorkspace';
import { ApiError } from '@/lib/api';
import AddChannelModal from '../components/AddChannelModal';
import ChannelList from '../components/ChannelList';
import WorkspaceConversation from '../components/WorkspaceConversation';
import WorkspaceMemberList from '../components/WorkspaceMemberList';
import {
  removeWorkspaceChannelFromCache,
  setWorkspaceChannelUnreadCount,
  workspaceChatChannelsQuery,
  workspaceChatMembersQuery,
} from '../queries/workspace-chat.queries';
import { deleteWorkspaceChannel, markWorkspaceChannelRead } from '../services/chat.service';
import type { WorkspaceChannel, WorkspaceChatMember } from '../types/chat.types';
import { getUnreadWorkspaceDmsByMember } from '../utils/workspace-chat-unread';

const EMPTY_WORKSPACE_MEMBERS: WorkspaceChatMember[] = [];
const DEFAULT_CHANNEL_NAME = 'general-ops';

function SOCChatPage() {
  const workspace = useWorkspace();
  const { id: workspaceId, name } = workspace;
  const currentRole = workspace.members[0]?.role;
  const canManageChannels = currentRole === 'OWNER' || currentRole === 'SOC_ADMIN';
  const { user } = useAuth();
  const userId = user?.id;
  const {
    socket,
    isConnected,
    onlineUsers,
    checkOnlineUsers,
    notifications,
    markNotificationAsRead,
  } = useSocket();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedChannelId = searchParams.get('channelId');
  const [selectedChannelId, setSelectedChannelId] = useState<string | undefined>(
    requestedChannelId ?? undefined,
  );
  const [previousRequestedChannelId, setPreviousRequestedChannelId] = useState(requestedChannelId);
  const [membersOpen, setMembersOpen] = useState(false);
  const [isAddChannelOpen, setIsAddChannelOpen] = useState(false);
  const [channelToRemove, setChannelToRemove] = useState<WorkspaceChannel | null>(null);
  const membersPanelId = useId();
  const membersToggle = useRef<HTMLButtonElement>(null);
  const refetchedChannelTargets = useRef(new Map<string, number>());
  const channelsQuery = useQuery(workspaceChatChannelsQuery(workspaceId, userId));
  const {
    data: channelData,
    isSuccess: channelsLoaded,
    isFetching: channelsFetching,
    refetch: refetchChannels,
  } = channelsQuery;
  const membersQuery = useQuery(workspaceChatMembersQuery(workspaceId, userId));
  const memberId = searchParams.get('memberId');
  const memberUsername = searchParams.get('memberUsername');
  const wantsDm = Boolean(memberId || memberUsername);
  const workspaceMembers = membersQuery.data?.members ?? EMPTY_WORKSPACE_MEMBERS;
  const member = workspaceMembers.find((teammate) => (
    memberId ? teammate.id === memberId : teammate.username === memberUsername
  ));
  const selectedMemberId = member?.id;

  // Remember the public channel when a teammate DM replaces it in the URL.
  if (previousRequestedChannelId !== requestedChannelId) {
    setPreviousRequestedChannelId(requestedChannelId);
    if (requestedChannelId) setSelectedChannelId(requestedChannelId);
  }

  const clearRemovedChannelSelection = useCallback((channelId: string) => {
    setSelectedChannelId((selected) => selected === channelId ? undefined : selected);
    if (requestedChannelId !== channelId) return;
    setSearchParams((current) => {
      const params = new URLSearchParams(current);
      params.delete('channelId');
      return params;
    }, { replace: true });
  }, [requestedChannelId, setSearchParams]);

  useEffect(() => {
    if (!requestedChannelId || !channelsLoaded || !channelData) return;
    if (channelData.channels.some(({ id }) => id === requestedChannelId)) {
      refetchedChannelTargets.current.delete(requestedChannelId);
      return;
    }
    if (channelsFetching) return;

    const { queryKey } = workspaceChatChannelsQuery(workspaceId, userId);
    const dataUpdateCount = queryClient.getQueryState(queryKey)?.dataUpdateCount;
    if (dataUpdateCount === undefined) return;
    const beforeRefetch = refetchedChannelTargets.current.get(requestedChannelId);
    if (beforeRefetch === undefined) {
      // A new channel link can arrive before the sidebar refreshes.
      refetchedChannelTargets.current.set(requestedChannelId, dataUpdateCount);
      void refetchChannels();
    } else if (dataUpdateCount > beforeRefetch) {
      clearRemovedChannelSelection(requestedChannelId);
    }
  }, [requestedChannelId, channelsLoaded, channelsFetching, channelData, refetchChannels, clearRemovedChannelSelection, queryClient, userId, workspaceId]);

  const closeRemovedChannel = useCallback((channelId: string) => {
    clearRemovedChannelSelection(channelId);
    setChannelToRemove((current) => current?.id === channelId ? null : current);
  }, [clearRemovedChannelSelection]);

  function handleChannelRemoved(channelId: string) {
    removeWorkspaceChannelFromCache(queryClient, workspaceId, userId, channelId);
    closeRemovedChannel(channelId);
  }

  useEffect(() => {
    if (!socket) return;
    const onChannelDeleted = (event: { workspaceId: string; channelId: string }) => {
      if (event.workspaceId === workspaceId) closeRemovedChannel(event.channelId);
    };
    socket.on('channel.deleted', onChannelDeleted);
    return () => { socket.off('channel.deleted', onChannelDeleted); };
  }, [socket, workspaceId, closeRemovedChannel]);

  const removeChannel = useMutation({
    mutationFn: (channel: WorkspaceChannel) => deleteWorkspaceChannel(workspaceId, channel.id),
    onSuccess: (_, channel) => {
      handleChannelRemoved(channel.id);
      showToast.success(`#${channel.name ?? 'channel'} removed.`);
    },
    onError: (error, channel) => {
      if (error instanceof ApiError && error.status === 404) handleChannelRemoved(channel.id);
      showToast.error(error.message, 'workspace-channel-remove');
    },
  });

  const markChannelReadThrough = useCallback(async (channelId: string, messageId: string) => {
    try {
      const result = await markWorkspaceChannelRead(channelId, messageId);
      const { queryKey } = workspaceChatChannelsQuery(workspaceId, userId);
      setWorkspaceChannelUnreadCount(queryClient, queryKey, channelId, result.unreadCount);
    } catch (error) {
      if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
        void refetchChannels();
      } else {
        showToast.error('Could not sync this channel’s read status.', `workspace-channel-read-${channelId}`);
      }
      throw error;
    }
  }, [queryClient, refetchChannels, userId, workspaceId]);

  const unreadDmsByMember = useMemo(
    () => getUnreadWorkspaceDmsByMember(notifications, workspaceId, workspaceMembers),
    [notifications, workspaceId, workspaceMembers],
  );
  const unreadCountsByMemberId = Object.fromEntries(
    Array.from(unreadDmsByMember, ([id, messages]) => [id, messages.length]),
  );

  const markMemberMessagesAsRead = useCallback((targetMemberId: string) => {
    const unreadMessages = unreadDmsByMember.get(targetMemberId);
    if (unreadMessages?.length) {
      void Promise.allSettled(
        unreadMessages.map(({ id }) => markNotificationAsRead(id)),
      );
    }
  }, [unreadDmsByMember, markNotificationAsRead]);

  useEffect(() => {
    if (selectedMemberId) markMemberMessagesAsRead(selectedMemberId);
  }, [selectedMemberId, markMemberMessagesAsRead]);

  const dmQuery = useQuery({
    queryKey: ['workspace-chat-dm', userId, workspaceId, member?.id],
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
    if (isConnected && roster) checkOnlineUsers(roster.members.map(({ id }) => id));
  }, [checkOnlineUsers, isConnected, roster]);

  const { error: channelsError, errorUpdatedAt: channelsErrorAt } = channelsQuery;
  const { error: membersError, errorUpdatedAt: membersErrorAt } = membersQuery;
  const { error: dmError, errorUpdatedAt: dmErrorAt } = dmQuery;
  useEffect(() => {
    if (channelsError) showToast.error(channelsError.message, `workspace-channels-${workspaceId}`);
    if (membersError) showToast.error(membersError.message, `workspace-chat-members-${workspaceId}`);
    if (dmError) showToast.error(dmError.message, `workspace-chat-dm-${workspaceId}`);
  }, [channelsError, channelsErrorAt, membersError, membersErrorAt, dmError, dmErrorAt, workspaceId]);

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
    const { queryKey } = workspaceChatChannelsQuery(workspaceId, userId);
    queryClient.setQueryData(
      queryKey,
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

  const channels = channelData?.channels ?? [];
  const defaultChannel = channels.find(({ name }) => name?.trim().toLowerCase() === DEFAULT_CHANNEL_NAME);
  const publicChannel = channels.find(({ id }) => id === selectedChannelId)
    ?? defaultChannel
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
            canManageChannels={canManageChannels}
            defaultChannelId={defaultChannel?.id}
            onCreateChannel={() => setIsAddChannelOpen(true)}
            onRemoveChannel={setChannelToRemove}
          />
          {canManageChannels && (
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
          userId={userId}
          member={member}
          workspaceName={name}
          onlineUsers={onlineUsers}
          onReadThrough={markChannelReadThrough}
          onChannelUnavailable={channelsQuery.refetch}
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
      {canManageChannels && isAddChannelOpen && (
        <AddChannelModal
          workspaceId={workspaceId}
          onClose={() => setIsAddChannelOpen(false)}
          onCreated={handleChannelCreated}
        />
      )}
      {canManageChannels && channelToRemove && (
        <ConfirmDialog
          isOpen
          title="Remove channel"
          message={`Permanently remove #${channelToRemove.name ?? 'channel'} and all its messages from this workspace?`}
          confirmText="Remove channel"
          loading={removeChannel.isPending}
          onConfirm={() => removeChannel.mutate(channelToRemove)}
          onCancel={() => setChannelToRemove(null)}
        />
      )}
    </div>
  );
}

export default SOCChatPage;
