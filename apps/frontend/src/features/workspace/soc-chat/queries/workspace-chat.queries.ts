import { queryOptions, type QueryClient } from '@tanstack/react-query';
import { getWorkspaceChannels, getWorkspaceChatMembers } from '../services/chat.service';

export function workspaceChatChannelsQuery(workspaceId: string, userId?: string) {
  return queryOptions({
    queryKey: ['workspace-chat-channels', userId, workspaceId] as const,
    queryFn: ({ signal }) => getWorkspaceChannels(workspaceId, signal),
    enabled: Boolean(userId),
    retry: false,
  });
}

export function workspaceChatMembersQuery(workspaceId: string, userId?: string) {
  return queryOptions({
    queryKey: ['workspace-chat-members', userId, workspaceId] as const,
    queryFn: ({ signal }) => getWorkspaceChatMembers(workspaceId, signal),
    enabled: Boolean(userId),
    retry: false,
  });
}

export function setWorkspaceChannelUnreadCount(
  queryClient: QueryClient,
  queryKey: ReturnType<typeof workspaceChatChannelsQuery>['queryKey'],
  channelId: string,
  unreadCount: number,
) {
  const channel = queryClient.getQueryData(queryKey)?.channels.find(({ id }) => id === channelId);
  if (!channel || channel.unreadCount === unreadCount) return;

  void queryClient.cancelQueries({ queryKey, exact: true });
  queryClient.setQueryData(queryKey, (current) => current && ({
    ...current,
    channels: current.channels.map((item) => (
      item.id === channelId ? { ...item, unreadCount } : item
    )),
  }));
}

export function removeWorkspaceChannelFromCache(
  queryClient: QueryClient,
  workspaceId: string,
  userId: string | undefined,
  channelId: string,
) {
  const { queryKey } = workspaceChatChannelsQuery(workspaceId, userId);
  void queryClient.cancelQueries({ queryKey, exact: true });
  queryClient.setQueryData(queryKey, (current) => current && ({
    ...current,
    channels: current.channels.filter(({ id }) => id !== channelId),
  }));
  queryClient.removeQueries({ queryKey: ['workspace-chat-history', userId, channelId], exact: true });
  void queryClient.invalidateQueries({ queryKey, exact: true });
}
