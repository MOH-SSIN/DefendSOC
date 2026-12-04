import { useEffect, useMemo, useRef, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Hash, Loader2, LockKeyhole } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import TypingIndicator from '@/components/ui/TypingIndicator';
import UserAvatar from '@/components/ui/UserAvatar';
import { showToast } from '@/components/ui/toast';
import WorkspaceRoleBadge from '@/features/workspace/components/WorkspaceRoleBadge';
import { useSocket } from '@/hooks/useSocket';
import { ApiError } from '@/lib/api';
import ChatMessages from './ChatMessages';
import MessageInput from './MessageInput';
import { getChannelHistory, HISTORY_PAGE_SIZE } from '../services/chat.service';
import type { SendMessageResult, WorkspaceChannel, WorkspaceChatMember, WorkspaceChatMessage } from '../types/chat.types';

const TYPING_REFRESH_MS = 1000;
const TYPING_IDLE_MS = 1800;
const PEER_TYPING_EXPIRY_MS = 4000;

export default function WorkspaceConversation({
  channel,
  userId,
  member,
}: {
  channel: WorkspaceChannel;
  userId: string | undefined;
  member?: WorkspaceChatMember;
}) {
  const { socket, isConnected } = useSocket();
  const [joinedSocketId, setJoinedSocketId] = useState<string>();
  const [joinFailed, setJoinFailed] = useState(false);
  const [joinAttempt, setJoinAttempt] = useState(0);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [liveMessages, setLiveMessages] = useState<WorkspaceChatMessage[]>([]);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const ownTypingTimer = useRef<number | undefined>(undefined);
  const lastTypingSignal = useRef(0);
  const { id: channelId, name } = channel;
  const recipientLabel = member?.username ?? `#${name ?? 'channel'}`;
  const ready = Boolean(isConnected && socket?.id && socket.id === joinedSocketId);
  const {
    data, error, errorUpdatedAt, isPending, isFetchNextPageError, isFetching, isFetchingNextPage,
    hasNextPage, fetchNextPage, refetch,
  } = useInfiniteQuery({
    queryKey: ['workspace-chat-history', userId, channelId],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => getChannelHistory(channelId, pageParam, signal),
    getNextPageParam: (page) => page.length === HISTORY_PAGE_SIZE ? page[0]?.id : undefined,
    retry: false,
  });

  const messages = useMemo(() => {
    const byId = new Map(liveMessages.map((message) => [message.id, message]));
    for (const page of data?.pages ?? []) {
      for (const message of page) byId.set(message.id, message);
    }
    return [...byId.values()].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
    );
  }, [data, liveMessages]);

  useEffect(() => {
    if (!socket || !isConnected) return;

    let cancelled = false;
    const typingTimers = new Map<string, number>();
    const onMessage = (message: WorkspaceChatMessage) => {
      if (message.channelId !== channelId) return;
      setLiveMessages((current) => current.some(({ id }) => id === message.id) ? current : [...current, message]);
    };
    const clearPeerTyping = (peerId: string) => {
      window.clearTimeout(typingTimers.get(peerId));
      typingTimers.delete(peerId);
      setTypingUsers((users) => users.filter((id) => id !== peerId));
    };
    const onTyping = (event: { channelId: string; userId: string; isTyping: boolean }) => {
      if (event.channelId !== channelId || event.userId === userId) return;
      const peerId = event.userId;
      if (event.isTyping) {
        window.clearTimeout(typingTimers.get(peerId));
        typingTimers.set(peerId, window.setTimeout(() => clearPeerTyping(peerId), PEER_TYPING_EXPIRY_MS));
        setTypingUsers((users) => users.includes(peerId) ? users : [...users, peerId]);
      } else {
        clearPeerTyping(peerId);
      }
    };
    const onDisconnect = () => {
      setJoinedSocketId(undefined);
      setTypingUsers([]);
    };

    socket.on('message.sent', onMessage);
    socket.on('typing_indicator', onTyping);
    socket.on('disconnect', onDisconnect);

    async function join() {
      if (!socket?.connected) return;
      try {
        const result: { success: boolean } = await socket.timeout(5000).emitWithAck('join_channel', { channelId });
        if (!result?.success) throw new Error('Channel join failed');
        if (cancelled) return;
        setJoinFailed(false);
        setJoinedSocketId(socket.id);
      } catch {
        if (cancelled) return;
        setJoinFailed(true);
        showToast.error('Could not connect to this conversation.', `workspace-chat-join-${channelId}`);
      }
      if (!cancelled) void refetch();
    }
    void join();

    return () => {
      cancelled = true;
      socket.off('message.sent', onMessage);
      socket.off('typing_indicator', onTyping);
      socket.off('disconnect', onDisconnect);
      for (const timer of typingTimers.values()) window.clearTimeout(timer);
      if (ownTypingTimer.current !== undefined) {
        window.clearTimeout(ownTypingTimer.current);
        ownTypingTimer.current = undefined;
        if (socket.connected) socket.emit('typing_stop', { channelId, isTyping: false });
      }
    };
  }, [socket, isConnected, channelId, userId, joinAttempt, refetch]);

  useEffect(() => {
    if (!error) return;
    showToast.error(
      isFetchNextPageError ? 'Could not load earlier messages.' : error.message,
      `workspace-chat-history-${channelId}`,
    );
  }, [error, errorUpdatedAt, isFetchNextPageError, channelId]);

  function stopTyping() {
    if (ownTypingTimer.current === undefined) return;
    window.clearTimeout(ownTypingTimer.current);
    ownTypingTimer.current = undefined;
    if (socket?.connected) socket.emit('typing_stop', { channelId, isTyping: false });
  }

  function changeDraft(value: string) {
    setDraft(value);
    if (!ready || !socket?.connected) return;
    if (!value.trim()) {
      stopTyping();
      return;
    }
    const now = performance.now();
    if (ownTypingTimer.current === undefined || now - lastTypingSignal.current >= TYPING_REFRESH_MS) {
      socket.emit('typing_start', { channelId, isTyping: true });
      lastTypingSignal.current = now;
    }
    window.clearTimeout(ownTypingTimer.current);
    ownTypingTimer.current = window.setTimeout(stopTyping, TYPING_IDLE_MS);
  }

  async function send() {
    const content = draft.trim();
    if (!ready || !socket?.connected || !content || sending) return;
    setSending(true);
    stopTyping();
    try {
      const result: SendMessageResult = await socket.timeout(8000).emitWithAck('send_message', { channelId, content });
      if (!result.success) {
        showToast.error(result.error, `workspace-chat-send-${channelId}`);
        return;
      }
      const message = result.message;
      setLiveMessages((current) => current.some(({ id }) => id === message.id) ? current : [...current, message]);
      setDraft('');
    } catch {
      showToast.error('Delivery was not confirmed. Check the conversation before sending again.', `workspace-chat-send-${channelId}`);
    } finally {
      setSending(false);
    }
  }

  if (!member && error instanceof ApiError && error.status === 403) {
    return <Navigate to="/workspaces" replace />;
  }

  const firstTyping = member?.username ?? messages.find(({ senderId }) => senderId === typingUsers[0])?.sender.username;
  const typingLabel = typingUsers.length > 1
    ? 'Several teammates are typing…'
    : `${firstTyping ?? 'A teammate'} is typing…`;
  const isTyping = ready && typingUsers.length > 0;
  const connectionLabel = ready ? 'Live' : isConnected && !joinFailed ? 'Connecting…' : 'Offline';

  return (
    <section aria-label={member ? `Direct message with ${recipientLabel}` : recipientLabel} className="flex min-h-0 min-w-0 flex-col overflow-hidden bg-page">
      <header className="flex shrink-0 items-center gap-3 border-b border-border bg-linear-to-r from-card to-sidebar px-3 py-3 sm:px-5 sm:py-4">
        {member ? (
          <span className="shrink-0" aria-hidden="true"><UserAvatar operator={member} size="md" /></span>
        ) : (
          <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary-text">
            <Hash size={20} aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h2 className="max-w-full truncate font-semibold tracking-tight text-text" title={recipientLabel}>{recipientLabel}</h2>
            {member && <WorkspaceRoleBadge role={member.role} />}
          </div>
          {member ? (
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-text-muted">
              <LockKeyhole size={12} aria-hidden="true" />
              Private workspace DM
            </p>
          ) : (
            <p className="text-xs text-text-muted">Public workspace channel</p>
          )}
        </div>
        <Badge role="status" tone={ready ? 'success' : 'neutral'} className="shrink-0 px-2.5 py-1">
          <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
          {connectionLabel}
        </Badge>
      </header>

      {isPending && (
        <div role="status" className="flex min-h-0 flex-1 items-center justify-center gap-2 overflow-hidden px-4 text-sm text-text-muted">
          <Loader2 size={16} className="text-primary motion-safe:animate-spin" aria-hidden="true" />
          Loading messages…
        </div>
      )}
      {data && (
        <ChatMessages
          messages={messages}
          currentUserId={userId}
          hasEarlier={Boolean(hasNextPage)}
          loadingEarlier={isFetchingNextPage}
          onLoadEarlier={() => { if (!isFetching) void fetchNextPage(); }}
        />
      )}
      {(error || (joinFailed && isConnected)) && (
        <div className="flex shrink-0 flex-wrap justify-center gap-2 px-3 py-2">
          {error && (
            <Button
              variant="secondary"
              disabled={isFetching}
              onClick={() => { void (isFetchNextPageError ? fetchNextPage() : refetch()); }}
            >
              {isFetchNextPageError ? 'Retry loading earlier messages' : 'Retry loading messages'}
            </Button>
          )}
          {joinFailed && isConnected && (
            <Button
              variant="secondary"
              onClick={() => { setJoinFailed(false); setJoinAttempt((attempt) => attempt + 1); }}
            >
              Reconnect to conversation
            </Button>
          )}
        </div>
      )}
      {!data && !isPending && <div className="flex-1" aria-hidden="true" />}
      <div className="flex h-8 shrink-0 items-center overflow-hidden px-4 sm:px-6">
        <TypingIndicator label={isTyping ? typingLabel : null} />
      </div>
      <MessageInput
        recipientLabel={recipientLabel}
        value={draft}
        disabled={!ready}
        sending={sending}
        onChange={changeDraft}
        onSend={() => { void send(); }}
        onBlur={stopTyping}
      />
    </section>
  );
}
