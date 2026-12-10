import { useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSocket } from '@/hooks/useSocket';
import {
  removeWorkspaceChannelFromCache,
  setWorkspaceChannelUnreadCount,
  workspaceChatChannelsQuery,
  workspaceChatMembersQuery,
} from '../queries/workspace-chat.queries';
import type { WorkspaceChatMessage } from '../types/chat.types';
import { getUnreadWorkspaceDmsByMember } from '../utils/workspace-chat-unread';

type WorkspaceChannelEvent = { workspaceId: string; channelId: string };

export function useWorkspaceChatUnreadCount(workspaceId: string, userId?: string) {
  const { socket, notifications } = useSocket();
  const queryClient = useQueryClient();
  const { data: channelData } = useQuery(workspaceChatChannelsQuery(workspaceId, userId));
  const { data: roster } = useQuery(workspaceChatMembersQuery(workspaceId, userId));

  useEffect(() => {
    if (!userId) return;

    const { queryKey: channelsKey } = workspaceChatChannelsQuery(workspaceId, userId);
    const { queryKey: membersKey } = workspaceChatMembersQuery(workspaceId, userId);
    const seenMessageIds = new Set<string>();
    let refreshTimer: number | undefined;

    const refreshChannels = () => {
      // An initial request may have started before the event reached this tab.
      void queryClient.cancelQueries({ queryKey: channelsKey, exact: true });
      void queryClient.invalidateQueries({ queryKey: channelsKey, exact: true });
    };

    const refreshWorkspaceChat = () => {
      refreshChannels();
      void queryClient.invalidateQueries({ queryKey: membersKey, exact: true });
    };

    const scheduleUnreadRefresh = () => {
      if (refreshTimer !== undefined) return;
      refreshTimer = window.setTimeout(() => {
        refreshTimer = undefined;
        refreshChannels();
      }, 180);
    };

    const onMessageSent = ({ id, channelId, senderId }: WorkspaceChatMessage) => {
      if (senderId === userId || seenMessageIds.has(id)) return;

      const cached = queryClient.getQueryData(channelsKey);
      const channel = cached?.channels.find((item) => item.id === channelId);
      if (cached && !channel) return;

      if (channel) {
        seenMessageIds.add(id);
        if (seenMessageIds.size > 2000) {
          const oldestId = seenMessageIds.values().next().value;
          if (oldestId) seenMessageIds.delete(oldestId);
        }
        setWorkspaceChannelUnreadCount(queryClient, channelsKey, channelId, (channel.unreadCount ?? 0) + 1);
      }
      scheduleUnreadRefresh();
    };

    const onChannelRead = (event: WorkspaceChannelEvent & { unreadCount: number }) => {
      if (event.workspaceId !== workspaceId) return;
      setWorkspaceChannelUnreadCount(queryClient, channelsKey, event.channelId, event.unreadCount);
      scheduleUnreadRefresh();
    };

    const onChannelCreated = (event: WorkspaceChannelEvent) => {
      if (event.workspaceId === workspaceId) refreshChannels();
    };

    const onChannelDeleted = (event: WorkspaceChannelEvent) => {
      if (event.workspaceId === workspaceId) {
        removeWorkspaceChannelFromCache(queryClient, workspaceId, userId, event.channelId);
      }
    };

    const onMembershipChange = (event: Event) => {
      const update = (event as CustomEvent<{ workspaceId: string }>).detail;
      if (update?.workspaceId === workspaceId) refreshWorkspaceChat();
    };

    socket?.on('connect', refreshWorkspaceChat);
    socket?.on('message.sent', onMessageSent);
    socket?.on('channel.read', onChannelRead);
    socket?.on('channel.created', onChannelCreated);
    socket?.on('channel.deleted', onChannelDeleted);
    window.addEventListener('defendsoc:workspace-members-updated', onMembershipChange);
    return () => {
      socket?.off('connect', refreshWorkspaceChat);
      socket?.off('message.sent', onMessageSent);
      socket?.off('channel.read', onChannelRead);
      socket?.off('channel.created', onChannelCreated);
      socket?.off('channel.deleted', onChannelDeleted);
      window.removeEventListener('defendsoc:workspace-members-updated', onMembershipChange);
      window.clearTimeout(refreshTimer);
    };
  }, [queryClient, socket, userId, workspaceId]);

  const unreadDms = useMemo(() => {
    const unreadByMember = getUnreadWorkspaceDmsByMember(notifications, workspaceId, roster?.members ?? []);
    return [...unreadByMember.values()].reduce((total, messages) => total + messages.length, 0);
  }, [notifications, roster, workspaceId]);
  const unreadChannels = channelData?.channels.reduce((total, channel) => total + (channel.unreadCount ?? 0), 0) ?? 0;

  return unreadChannels + unreadDms;
}
