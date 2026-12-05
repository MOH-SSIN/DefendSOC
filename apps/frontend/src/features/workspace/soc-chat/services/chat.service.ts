import { apiFetch } from '@/lib/api';
import type { WorkspaceChannel, WorkspaceChatMember, WorkspaceChatMessage } from '../types/chat.types';

export const HISTORY_PAGE_SIZE = 30;

export function getWorkspaceChannels(workspaceId: string, signal: AbortSignal) {
  return apiFetch<{ channels: WorkspaceChannel[] }>(
    `/api/v1/chat/workspaces/${workspaceId}/channels`,
    { signal },
  );
}

export function getWorkspaceChatMembers(workspaceId: string, signal: AbortSignal) {
  return apiFetch<{ members: WorkspaceChatMember[] }>(
    `/api/v1/chat/workspaces/${workspaceId}/members`,
    { signal },
  );
}

export async function getChannelHistory(
  channelId: string,
  cursor: string | undefined,
  signal: AbortSignal,
) {
  const params = new URLSearchParams({ limit: String(HISTORY_PAGE_SIZE) });
  if (cursor) params.set('cursor', cursor);
  const { data } = await apiFetch<{ data: WorkspaceChatMessage[] }>(
    `/api/v1/chat/channels/${channelId}/messages?${params}`,
    { signal },
  );
  return data;
}
