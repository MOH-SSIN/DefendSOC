import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  History,
  Loader2,
  Lock,
  Send,
  ShieldCheck,
} from 'lucide-react';
import UserAvatar from '@/components/ui/UserAvatar';
import { useSocket } from '@/hooks/useSocket';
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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
      setErrorMsg(null);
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
        setErrorMsg(
          err instanceof Error ? err.message : 'Failed to load direct channel.',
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
  }, [friend.id]);

  // Focus composer automatically once the direct channel is ready
  useEffect(() => {
    if (!isLoadingChannel && channelId && isConnected) {
      inputRef.current?.focus();
    }
  }, [isLoadingChannel, channelId, isConnected]);

  // 2. Join Socket.IO room & bind live message/typing listeners (re-runs on reconnect)
  useEffect(() => {
    if (!socket || !channelId || !isConnected) return;

    setErrorMsg(null);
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

    const handleSocketError = (payload: { message?: string }) => {
      if (payload?.message) {
        setErrorMsg(payload.message);
      }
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
    if (!content || !socket || !channelId || !isConnected) return;

    setErrorMsg(null);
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
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to load earlier messages.',
      );
    } finally {
      setIsLoadingOlder(false);
    }
  };

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#080C14] text-slate-100">
      {/* Conversation Header */}
      <header className="flex shrink-0 items-center justify-between border-b border-slate-800 bg-[#0B1120] px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          {onBackMobile && (
            <button
              type="button"
              onClick={onBackMobile}
              aria-label="Back to friends roster"
              className="shrink-0 rounded-lg border border-slate-800 p-1.5 text-slate-300 md:hidden"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}

          <div className="relative shrink-0">
            <UserAvatar operator={friend} size="md" />
            <span
              className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#0B1120] ${
                isOnline ? 'bg-emerald-400' : 'bg-slate-600'
              }`}
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-sm font-semibold text-slate-100">
                {friend.username.charAt(0).toUpperCase() +
                  friend.username.slice(1)}
              </h3>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-cyan-500/25 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan-400">
                <Lock className="h-2.5 w-2.5" />
                DIRECT
              </span>
            </div>
            <p className="truncate font-mono text-[10px] text-slate-400">
              {isOnline ? 'ONLINE • WSS ENCRYPTED' : 'OFFLINE • STORE & FORWARD'}
            </p>
          </div>
        </div>

        <div className="hidden shrink-0 items-center gap-1.5 font-mono text-[10px] text-slate-400 sm:flex">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          <span>{isConnected ? 'CHANNEL LOCKED' : 'RECONNECTING...'}</span>
        </div>
      </header>

      {/* Scrollable Message Feed */}
      <div
        ref={feedContainerRef}
        className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4"
      >
        {isLoadingChannel ? (
          <div className="flex h-full items-center justify-center text-xs text-slate-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-cyan-400" />
            Negotiating direct channel...
          </div>
        ) : errorMsg ? (
          <div className="mx-auto max-w-md rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-center text-xs text-rose-300">
            {errorMsg}
          </div>
        ) : (
          <>
            {hasMoreHistory && messages.length > 0 && (
              <div className="flex justify-center pb-2">
                <button
                  type="button"
                  onClick={() => void handleLoadOlder()}
                  disabled={isLoadingOlder}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0B1120] px-3 py-1.5 font-mono text-[11px] text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-300 disabled:opacity-50"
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
                <p className="text-xs font-medium text-slate-300">
                  Direct channel established with {friend.username}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Messages are persisted to PostgreSQL and delivered over WSS.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isOwn = isOwnMessage(msg, currentUser);
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      isOwn ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                        isOwn
                          ? 'rounded-br-sm border border-cyan-500/35 bg-cyan-500/15 text-slate-100'
                          : 'rounded-bl-sm border border-slate-800 bg-[#0F172A] text-slate-200'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">
                        {msg.content}
                      </p>
                    </div>
                    <span className="mt-1 px-1 font-mono text-[10px] text-slate-500">
                      {isOwn ? 'You' : friend.username} &bull;{' '}
                      {formatMessageTime(msg.createdAt)}
                    </span>
                  </div>
                );
              })
            )}

            {isFriendTyping && (
              <div className="flex items-center gap-2 text-xs text-cyan-400">
                <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-[#0F172A] px-3 py-2">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-400 [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-400 [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-400" />
                </div>
                <span className="font-mono text-[10px] text-slate-400">
                  {friend.username} is typing...
                </span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSendMessage}
        className="shrink-0 border-t border-slate-800 bg-[#0B1120] p-3"
      >
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={draft}
            disabled={!channelId || !isConnected}
            onChange={(e) => handleDraftChange(e.target.value)}
            placeholder={
              isConnected
                ? `Transmit encrypted message to ${friend.username}...`
                : 'Reconnecting to WebSocket gateway...'
            }
            className="min-w-0 flex-1 rounded-xl border border-slate-800 bg-[#080C14] px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 transition focus:border-cyan-500/60 focus:outline-none disabled:opacity-50"
          />

          <button
            type="submit"
            disabled={!draft.trim() || !channelId || !isConnected}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-cyan-500/20 px-4 py-2.5 text-xs font-semibold text-cyan-300 ring-1 ring-cyan-500/50 transition hover:bg-cyan-500/30 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
            Send
          </button>
        </div>
      </form>
    </section>
  );
}