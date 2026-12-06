import type { OperatorProfile } from '@/features/global/dm/types/friends-dms.types';
import type { WorkspaceRole } from '@/features/global/workspaces/types/workspace.types';

export interface WorkspaceChannel {
  id: string;
  name: string | null;
  unreadCount?: number;
}

export type WorkspaceChatMember = Pick<OperatorProfile, 'id' | 'username' | 'avatarUrl' | 'bio'> & {
  role: WorkspaceRole;
};

export interface WorkspaceChatMessage {
  id: string;
  channelId: string;
  senderId: string;
  content: string;
  createdAt: string;
  sender: OperatorProfile & { role?: WorkspaceRole | null };
}

export type SendMessageResult =
  | { success: true; message: WorkspaceChatMessage }
  | { success: false; error: string };
