export type FriendshipStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

export interface OperatorProfile {
  id: string;
  username: string;
  email?: string;
  avatarUrl: string | null;
  isEmailVerified?: boolean;
  bio?: string | null;
}

export interface FriendshipRecord {
  id: string;
  senderId: string;
  receiverId: string;
  status: FriendshipStatus;
  sender?: OperatorProfile;
  receiver?: OperatorProfile;
  createdAt: string;
  updatedAt?: string;
}

export interface FriendEntry {
  friendshipId?: string;
  friend: OperatorProfile;
}

export type FriendRosterEntry = FriendEntry;

export interface RespondFriendRequestPayload {
  senderId: string;
  status: 'ACCEPTED' | 'REJECTED';
}

export interface DirectChannel {
  id: string;
  channelId?: string;
  name?: string | null;
  type?: 'DIRECT' | 'PUBLIC';
  workspaceId?: string | null;
  createdAt?: string;
}

export interface ChatMessage {
  id: string;
  channelId: string;
  senderId: string;
  content: string;
  createdAt: string;
  sender?: OperatorProfile;
}

export interface DmSessionPayload {
  channelId: string;
  channel?: DirectChannel;
  messages: ChatMessage[];
}

export interface FriendDmPreview {
  friendId: string;
  channelId: string | null;
  lastMessage: Pick<ChatMessage, 'senderId' | 'content' | 'createdAt'> | null;
}

export interface TypingIndicatorPayload {
  channelId: string;
  userId: string;
  isTyping: boolean;
}
