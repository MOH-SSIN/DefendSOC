import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  History,
  Loader2,
  Lock,
  MessageSquare,
  Send,
} from 'lucide-react';
import ViewProfileButton from '@/features/global/components/ViewProfileButton';
import UserAvatar from '@/components/ui/UserAvatar';
import TypingIndicator from '@/components/ui/TypingIndicator';
import Button from '@/components/ui/Button';
import { showToast } from '@/components/ui/toast';
import { useSocket } from '@/hooks/useSocket';
import { MESSAGE_LIMIT } from '@/lib/chat';
import { dmService } from '../services/friends-dms.service';
import type {
  ChatMessage,
  OperatorProfile,
  TypingIndicatorPayload,
} from '../types/friends-dms.types';

interface DirectChatPaneProps {
  currentUser: OperatorProfile;
  friend: OperatorProfile;
  isOnline: boolean;
  onBackMobile?: () => void;
}

const INITIAL_PAGE_SIZE = 30;
const TYPING_DEBOUNCE_MS = 1800;

function formatMessageTime(isoDate: string): string {
  if (!isoDate) return '';
  return new Date(isoDate).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isOwnMessage(msg: ChatMessage, currentUser: OperatorProfile): boolean {
  const senderId = msg.senderId ?? msg.sender?.id;
  if (senderId && currentUser.id) {
    return senderId === currentUser.id;
  }
  if (msg.sender?.username && currentUser.username) {
    return (
      msg.sender.username.toLowerCase() === currentUser.username.toLowerCase()
    );
  }
  return false;
}

export function DirectChatPane({
  currentUser,
  friend,
  isOnline,
  onBackMobile,
}: DirectChatPaneProps) {
  const { socket, isConnected } = useSocket();

  const [channelId, setChannelId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [isLoadingChannel, setIsLoadingChannel] = useState(true);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [hasMoreHistory, setHasMoreHistory] = useState(false);
  const [isFriendTyping, setIsFriendTyping] = useState(false);
  const [channelLoadAttempt, setChannelLoadAttempt] = useState(0);

  const feedContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const isTypingEmittedRef = useRef(false);
  const skipNextAutoScrollRef = useRef(false);
  const isInitialHydrationRef = useRef(true);

  // 1. Negotiate DM channel & hydrate initial history via REST
  useEffect(() => {
    let isCancelled = false;

    async function initChannel() {
      setIsLoadingChannel(true);
      setChannelId(null);
      setMessages([]);
      setDraft('');
      setHasMoreHistory(false);
      setIsFriendTyping(false);
      isTypingEmittedRef.current = false;
      isInitialHydrationRef.current = true;

      if (typingTimeoutRef.current) {
        window.clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }

      try {
        const session = await dmService.openGlobalDmChannel(friend.id);
        if (isCancelled) return;

        setChannelId(session.channelId);
        setMessages(session.messages);
        setHasMoreHistory(session.messages.length >= INITIAL_PAGE_SIZE);
      } catch (err) {
        if (isCancelled) return;
        showToast.error(
          err instanceof Error ? err.message : 'Failed to load direct channel.',
          `dm-load-${friend.id}`,
        );
      } finally {
        if (!isCancelled) {
          setIsLoadingChannel(false);
        }
      }
    }

    void initChannel();
    return () => {
      isCancelled = true;
    };
  }, [friend.id, channelLoadAttempt]);

  // Focus composer automatically once the direct channel is ready
  useEffect(() => {
    if (!isLoadingChannel && channelId && isConnected) {
      inputRef.current?.focus();
    }
  }, [isLoadingChannel, channelId, isConnected]);

  // 2. Join Socket.IO room & bind live message/typing listeners (re-runs on reconnect)
  useEffect(() => {
    if (!socket || !channelId || !isConnected) return;

    socket.emit('join_dm', {
      channelId,
      targetUserId: friend.id,
    });
    socket.emit('join_channel', { channelId });

    const handleIncomingMessage = (incoming: ChatMessage) => {
      if (incoming.channelId !== channelId) return;

      setMessages((prev) => {
        if (prev.some((m) => m.id === incoming.id)) return prev;
        return [...prev, incoming];
      });

      if (!isOwnMessage(incoming, currentUser)) {
        setIsFriendTyping(false);
      }
    };

    const handleTypingIndicator = (payload: TypingIndicatorPayload) => {
      if (payload.channelId !== channelId) return;
      if (payload.userId === friend.id) {
        setIsFriendTyping(Boolean(payload.isTyping));
      }
    };

    const handleSocketError = (payload: { message?: string | string[] }) => {
      const message = Array.isArray(payload?.message) ? payload.message.join(', ') : payload?.message;
      showToast.error(message || 'The chat request failed.', `dm-socket-${channelId}`);
    };

    socket.on('new_message', handleIncomingMessage);
    socket.on('message.sent', handleIncomingMessage);
    socket.on('typing_indicator', handleTypingIndicator);
    socket.on('new.error', handleSocketError);

    return () => {
      socket.off('new_message', handleIncomingMessage);
      socket.off('message.sent', handleIncomingMessage);
      socket.off('typing_indicator', handleTypingIndicator);
      socket.off('new.error', handleSocketError);

      if (typingTimeoutRef.current) {
        window.clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      if (isTypingEmittedRef.current) {
        socket.emit('typing_stop', { channelId, isTyping: false });
        isTypingEmittedRef.current = false;
      }
    };
  }, [socket, channelId, isConnected, friend.id, currentUser]);

  // 3. Scroll ONLY the inner message feed (never leaks to outer layout containers)
  useEffect(() => {
    if (skipNextAutoScrollRef.current) {
      skipNextAutoScrollRef.current = false;
      return;
    }

    const container = feedContainerRef.current;
    if (!container) return;

    const behavior = isInitialHydrationRef.current ? 'auto' : 'smooth';
    if (!isLoadingChannel) {
      isInitialHydrationRef.current = false;
    }

    container.scrollTo({
      top: container.scrollHeight,
      behavior,
    });
  }, [messages.length, isFriendTyping, isLoadingChannel]);

  const stopTypingSignal = useCallback(() => {
    if (!socket || !channelId || !isTypingEmittedRef.current) return;
    socket.emit('typing_stop', { channelId, isTyping: false });
    isTypingEmittedRef.current = false;
  }, [socket, channelId]);

  const handleDraftChange = (value: string) => {
    setDraft(value);
    if (!socket || !channelId || !isConnected) return;

    if (value.trim().length === 0) {
      if (typingTimeoutRef.current) {
        window.clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      stopTypingSignal();
      return;
    }

    if (!isTypingEmittedRef.current) {
      socket.emit('typing_start', { channelId, isTyping: true });
      isTypingEmittedRef.current = true;
    }

    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = window.setTimeout(() => {
      stopTypingSignal();
    }, TYPING_DEBOUNCE_MS);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || draft.length > MESSAGE_LIMIT || !socket || !channelId || !isConnected) return;

    socket.emit('send_message', {
      channelId,
      content,
    });

    setDraft('');
    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    stopTypingSignal();
  };

  // 4. Cursor pagination: load strictly older messages without shifting live feed
  const handleLoadOlder = async () => {
    if (!channelId || isLoadingOlder || !hasMoreHistory || messages.length === 0) {
      return;
    }

    const oldestMessageId = messages[0].id;
    const container = feedContainerRef.current;
    const prevScrollHeight = container?.scrollHeight ?? 0;

    setIsLoadingOlder(true);
    try {
      const older = await dmService.getOlderMessages(
        channelId,
        oldestMessageId,
        INITIAL_PAGE_SIZE,
      );

      if (older.length < INITIAL_PAGE_SIZE) {
        setHasMoreHistory(false);
      }

      if (older.length > 0) {
        skipNextAutoScrollRef.current = true;
        setMessages((prev) => {
          const existingIds = new Set(prev.map((m) => m.id));
          const uniqueOlder = older.filter((m) => !existingIds.has(m.id));
          return [...uniqueOlder, ...prev];
        });

        requestAnimationFrame(() => {
          if (container) {
            const newScrollHeight = container.scrollHeight;
            container.scrollTop = newScrollHeight - prevScrollHeight;
          }
        });
      }
    } catch (err) {
      showToast.error(
        err instanceof Error ? err.message : 'Unable to load earlier messages.',
        `dm-history-${channelId}`,
      );
    } finally {
      setIsLoadingOlder(false);
    }
  };

  const isLive = isConnected && !isLoadingChannel && Boolean(channelId);
  const connectionLabel = isLive
    ? 'Live'
    : !isConnected
      ? 'Reconnecting…'
      : isLoadingChannel
        ? 'Connecting…'
        : 'Unavailable';

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#080C14] text-slate-100">
      {/* Conversation Header */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800/70 bg-[#070B12] px-3 py-3 sm:gap-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {onBackMobile && (
            <button
              type="button"
              onClick={onBackMobile}
              aria-label="Back to friends list"
              className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-cyan-400 md:hidden"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}

          <ViewProfileButton profile={friend} className="relative shrink-0">
            <UserAvatar operator={friend} size="md" shape="rounded" />
            <span
              aria-hidden="true"
              className={`absolute right-0 bottom-0 size-2.5 rounded-full ring-2 ring-[#070B12] ${
                isOnline ? 'bg-emerald-400' : 'bg-slate-600'
              }`}
            />
          </ViewProfileButton>

          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-slate-100" title={friend.username}>
              {friend.username.charAt(0).toUpperCase() + friend.username.slice(1)}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-400">
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-800 bg-white/[0.025] px-1.5 py-0.5 text-[10px] text-slate-300">
                <Lock size={10} aria-hidden="true" />
                Direct
              </span>
              <span>{isOnline ? 'Online' : 'Offline'}</span>
            </div>
          </div>
        </div>

        <span
          role="status"
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] font-medium sm:px-3 sm:py-1.5 ${isLive
            ? 'border-emerald-400/15 bg-emerald-400/[0.06] text-emerald-300'
            : 'border-slate-800 bg-white/[0.025] text-slate-400'
          }`}
        >
          <span className={`size-1.5 rounded-full ${isLive ? 'bg-emerald-400' : 'bg-slate-500'}`} aria-hidden="true" />
          {connectionLabel}
        </span>
      </header>

      {/* Scrollable Message Feed */}
      <div
        ref={feedContainerRef}
        className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-3 sm:px-6 sm:py-5"
      >
        {isLoadingChannel ? (
          <div className="flex h-full items-center justify-center text-xs text-slate-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-cyan-400" />
            Negotiating direct channel...
          </div>
        ) : !channelId ? (
          <div className="flex h-full items-center justify-center">
            <Button variant="secondary" onClick={() => setChannelLoadAttempt((attempt) => attempt + 1)}>
              Retry opening conversation
            </Button>
          </div>
        ) : (
          <>
            {hasMoreHistory && messages.length > 0 && (
              <div className="flex justify-center pb-2">
                <button
                  type="button"
                  onClick={() => void handleLoadOlder()}
                  disabled={isLoadingOlder}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-[#0D1422] px-3 py-1.5 text-xs text-slate-300 transition-colors hover:border-cyan-500/35 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:opacity-50"
                >
                  {isLoadingOlder ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <History className="h-3 w-3" />
                  )}
                  {isLoadingOlder ? 'Loading history...' : 'Load earlier messages'}
                </button>
              </div>
            )}

            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <span className="mb-3 grid size-11 place-items-center rounded-xl border border-cyan-500/15 bg-cyan-500/[0.06] text-cyan-300">
                  <MessageSquare size={18} aria-hidden="true" />
                </span>
                <p className="text-sm font-medium text-slate-200">No messages yet</p>
                <p className="mt-1 text-xs text-slate-400">Send a message to start the conversation.</p>
              </div>
            ) : (
              messages.map((msg) => {
                const isOwn = isOwnMessage(msg, currentUser);
                return (
                  <div
                    key={msg.id}
                    className={`mx-auto flex w-full max-w-6xl flex-col gap-1.5 ${
                      isOwn ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div className={`flex max-w-full items-center gap-2 ${isOwn ? 'flex-row-reverse' : ''}`}>
                      <ViewProfileButton profile={isOwn ? currentUser : friend} className={`flex min-w-0 items-center gap-2 text-xs font-medium text-slate-300 hover:underline ${isOwn ? 'flex-row-reverse' : ''}`}>
                        <UserAvatar operator={isOwn ? currentUser : friend} size="xs" />
                        <span className="truncate">{isOwn ? 'You' : friend.username}</span>
                      </ViewProfileButton>
                      <div className={`flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 ${isOwn ? 'justify-end' : ''}`}>
                        <span className="rounded-md border border-slate-800 px-1.5 py-0.5 text-[10px] font-medium leading-none text-slate-400">DM</span>
                        <time dateTime={msg.createdAt} className="text-[11px] whitespace-nowrap tabular-nums text-slate-400">
                          {formatMessageTime(msg.createdAt)}
                        </time>
                      </div>
                    </div>
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2 text-sm leading-6 sm:max-w-[78%] sm:px-4 ${
                        isOwn
                          ? 'rounded-tr-sm bg-blue-600 text-white'
                          : 'rounded-tl-sm border border-slate-800/90 bg-[#111827] text-slate-200'
                      }`}
                    >
                      <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                        {msg.content}
                      </p>
                    </div>
                  </div>
                );
              })
            )}

            <TypingIndicator label={isFriendTyping ? `${friend.username} is typing…` : null} />
          </>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSendMessage}
        className="shrink-0 border-t border-slate-800/70 bg-[#080C14] px-3 pt-3 pb-2.5 sm:px-6 sm:pt-4 sm:pb-3"
      >
        <div className="mx-auto flex max-w-6xl items-center gap-2 rounded-xl border border-slate-800/90 bg-[#0D1422] p-1.5 transition-colors focus-within:border-blue-500/45">
          <input
            ref={inputRef}
            type="text"
            aria-label={`Message ${friend.username}`}
            maxLength={MESSAGE_LIMIT}
            value={draft}
            disabled={!channelId || !isConnected}
            onChange={(e) => handleDraftChange(e.target.value)}
            placeholder={
              isConnected
                ? `Message ${friend.username}…`
                : 'Reconnecting…'
            }
            className="min-h-9 min-w-0 flex-1 bg-transparent px-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none disabled:opacity-50 sm:px-3"
          />

          <button
            type="submit"
            disabled={!draft.trim() || draft.length > MESSAGE_LIMIT || !channelId || !isConnected}
            aria-label="Send message"
            title="Send message"
            className="grid size-9 shrink-0 place-items-center rounded-lg bg-blue-600 text-white transition-colors enabled:hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 disabled:cursor-not-allowed disabled:bg-slate-800/70 disabled:text-slate-500"
          >
            <Send size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="mx-auto mt-1.5 flex max-w-6xl flex-wrap items-center justify-between gap-x-3 px-1 text-[11px] text-slate-400">
          <p>Press Enter to send · Never share credentials or classified secrets in chat.</p>
          {draft.length >= MESSAGE_LIMIT - 50 && (
            <span className={`ml-auto tabular-nums ${draft.length === MESSAGE_LIMIT ? 'text-warning' : ''}`}>
              {draft.length} / {MESSAGE_LIMIT} characters
            </span>
          )}
        </div>
      </form>
    </section>
  );
}
