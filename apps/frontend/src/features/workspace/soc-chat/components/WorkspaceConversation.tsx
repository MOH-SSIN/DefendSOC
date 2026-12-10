import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Hash, Loader2, LockKeyhole } from 'lucide-react';
import Button from '@/components/ui/Button';
import { showToast } from '@/components/ui/toast';
import UserAvatar from '@/components/ui/UserAvatar';
import ViewProfileButton from '@/features/global/components/ViewProfileButton';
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
  workspaceName,
  onlineUsers,
  onReadThrough,
  onChannelUnavailable,
}: {
  channel: WorkspaceChannel;
  userId: string | undefined;
  member?: WorkspaceChatMember;
  workspaceName?: string;
  onlineUsers: Set<string>;
  onReadThrough?: (channelId: string, messageId: string) => Promise<void>;
  onChannelUnavailable: () => void;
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
  const readTimer = useRef<number | undefined>(undefined);
  const pendingReadMessageId = useRef<string | undefined>(undefined);
  const lastRequestedReadMessageId = useRef<string | undefined>(undefined);
  const readRequestInFlight = useRef(false);
  const pendingReadWaiters = useRef<Array<{
    resolve: () => void;
    reject: (error: unknown) => void;
  }>>([]);
  const { id: channelId, name } = channel;
  const recipientLabel = member?.username ?? `#${name ?? 'channel'}`;
  const workspaceLabel = workspaceName?.trim() || 'this workspace';
  const conversationTitle = member
    ? `Private conversation with ${recipientLabel}`
    : `Workspace conversation in #${name ?? 'channel'}`;
  const conversationDescription = member
    ? `This direct message is shared only between you and ${recipientLabel}.`
    : `Messages in this channel are shared with active members of ${workspaceLabel}.`;
  const channelLabel = member
    ? `PRIVATE DM · ${workspaceName?.trim() || 'WORKSPACE'}`
    : `CHANNEL · #${name ?? 'channel'}`;
  const ready = Boolean(isConnected && socket?.id && socket.id === joinedSocketId);

  const flushReadThrough = useCallback(async () => {
    if (readRequestInFlight.current || !pendingReadMessageId.current || !onReadThrough) return;

    const messageId = pendingReadMessageId.current;
    pendingReadMessageId.current = undefined;
    const waiters = pendingReadWaiters.current.splice(0);
    readRequestInFlight.current = true;
    try {
      await onReadThrough(channelId, messageId);
      lastRequestedReadMessageId.current = messageId;
      waiters.forEach(({ resolve }) => resolve());
    } catch (error) {
      waiters.forEach(({ reject }) => reject(error));
    } finally {
      readRequestInFlight.current = false;
      if (pendingReadMessageId.current && readTimer.current === undefined) {
        readTimer.current = window.setTimeout(() => {
          readTimer.current = undefined;
          void flushReadThrough();
        }, 0);
      }
    }
  }, [channelId, onReadThrough]);

  const handleReadThrough = useCallback((messageId: string): Promise<void> => {
    if (
      member ||
      !ready ||
      !onReadThrough ||
      lastRequestedReadMessageId.current === messageId
    ) {
      return Promise.resolve();
    }

    pendingReadMessageId.current = messageId;
    const request = new Promise<void>((resolve, reject) => {
      pendingReadWaiters.current.push({ resolve, reject });
    });
    if (readTimer.current !== undefined) window.clearTimeout(readTimer.current);
    readTimer.current = window.setTimeout(() => {
      readTimer.current = undefined;
      void flushReadThrough();
    }, 120);
    return request;
  }, [flushReadThrough, member, onReadThrough, ready]);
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
    const queuedReads = pendingReadWaiters.current;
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
      if (readTimer.current !== undefined) {
        window.clearTimeout(readTimer.current);
        readTimer.current = undefined;
      }
      queuedReads.splice(0).forEach(({ reject }) => {
        reject(new Error('Conversation closed before read status was saved.'));
      });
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
    if (!member && error instanceof ApiError && (error.status === 403 || error.status === 404)) {
      onChannelUnavailable();
      return;
    }
    showToast.error(
      isFetchNextPageError ? 'Could not load earlier messages.' : error.message,
      `workspace-chat-history-${channelId}`,
    );
  }, [error, errorUpdatedAt, isFetchNextPageError, channelId, member, onChannelUnavailable]);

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

  const firstTyping = member?.username ?? messages.find(({ senderId }) => senderId === typingUsers[0])?.sender.username;
  const typingLabel = typingUsers.length > 1
    ? 'Several teammates are typing…'
    : `${firstTyping ?? 'A teammate'} is typing…`;
  const isTyping = ready && typingUsers.length > 0;
  const connectionLabel = ready ? 'Live' : isConnected && !joinFailed ? 'Connecting…' : 'Offline';

  return (
    <section aria-label={member ? `Direct message with ${recipientLabel}` : recipientLabel} className="flex min-h-0 min-w-0 flex-col overflow-hidden bg-page">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.06] bg-[#080c14] px-4 py-3.5 sm:px-7">
        <div className="flex min-w-0 items-center gap-3">
          {member ? (
            <ViewProfileButton profile={member} workspace={workspaceName ? { name: workspaceName, role: member.role } : undefined} className="relative shrink-0 rounded-2xl ring-2 ring-[#080c14]">
              <UserAvatar operator={member} size="md" shape="rounded" />
              <span
                role="img"
                title={onlineUsers.has(member.id) ? 'Online' : 'Offline'}
                aria-label={onlineUsers.has(member.id) ? 'Online' : 'Offline'}
                className={`absolute right-0 bottom-0 size-3 rounded-full ring-2 ring-[#080c14] ${onlineUsers.has(member.id) ? 'bg-emerald-400' : 'bg-slate-600'}`}
              />
            </ViewProfileButton>
          ) : (
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-blue-500/20 bg-blue-500/[0.08] text-blue-300">
              <Hash size={20} aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
              <h2 className="max-w-full truncate text-sm font-medium tracking-tight text-slate-100 sm:text-base" title={recipientLabel}>
                {recipientLabel}
              </h2>
              {member && (
                <WorkspaceRoleBadge
                  role={member.role}
                  className="rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                />
              )}
            </div>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-500">
              {member ? (
                <>
                  <LockKeyhole size={12} aria-hidden="true" />
                  Private workspace DM
                </>
              ) : (
                <>
                  Public channel{workspaceName ? ` · ${workspaceName}` : ''}
                </>
              )}
            </p>
          </div>
        </div>
        <span
          role="status"
          className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-medium ${ready
            ? 'border-emerald-400/15 bg-emerald-400/[0.06] text-emerald-300'
            : 'border-white/[0.08] bg-white/[0.03] text-slate-400'
            }`}
        >
          <span className={`size-1.5 rounded-full ${ready ? 'bg-emerald-400' : 'bg-slate-500'}`} aria-hidden="true" />
          {connectionLabel}
        </span>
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
          onlineUsers={onlineUsers}
          conversationTitle={conversationTitle}
          conversationDescription={conversationDescription}
          channelLabel={channelLabel}
          hasEarlier={Boolean(hasNextPage)}
          loadingEarlier={isFetchingNextPage}
          onLoadEarlier={() => { if (!isFetching) void fetchNextPage(); }}
          onReadThrough={!member && ready ? handleReadThrough : undefined}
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
      <div
        role="status"
        className={isTyping
          ? 'flex min-h-9 shrink-0 items-center gap-3 overflow-hidden px-6 sm:px-10'
          : 'sr-only'}
      >
        {isTyping && (
          <>
            <span className="truncate text-xs text-slate-500">{typingLabel}</span>
            <span className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
              <span className="size-1.5 rounded-full bg-cyan-400 motion-safe:animate-bounce [animation-delay:-0.2s]" />
              <span className="size-1.5 rounded-full bg-cyan-400/80 motion-safe:animate-bounce [animation-delay:-0.1s]" />
              <span className="size-1.5 rounded-full bg-cyan-400/60 motion-safe:animate-bounce" />
            </span>
          </>
        )}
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
