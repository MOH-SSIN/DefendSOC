import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  History,
  Loader2,
  Lock,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useSocket } from '@/hooks/useSocket';
import { dmService } from '../services/dm.service';
import type { ChatMessage, OperatorProfile } from '../types/dm.types';

interface DirectChatPaneProps {
  currentUser: OperatorProfile;
  friend: OperatorProfile;
  isOnline: boolean;
  onBackMobile?: () => void;
}

interface TypingEventPayload {
  channelId: string;
  userId: string;
  isTyping: boolean;
}

function formatMessageTime(isoDate: string): string {
  return new Date(isoDate).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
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
  const [page, setPage] = useState(1);
  const [hasMoreHistory, setHasMoreHistory] = useState(true);
  const [isFriendTyping, setIsFriendTyping] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const isTypingEmittedRef = useRef(false);

  // 1. Open/Fetch DM channel & initial messages via REST
  useEffect(() => {
    let isCancelled = false;

    async function initChannel() {
      setIsLoadingChannel(true);
      setErrorMsg(null);
      setChannelId(null);
      setMessages([]);
      setPage(1);
      setHasMoreHistory(true);
      setIsFriendTyping(false);

      try {
        const session = await dmService.openGlobalDmChannel(friend.id);
        if (isCancelled) return;
        setChannelId(session.channel.id);
        setMessages(session.messages);
        if (session.messages.length < 10) {
          setHasMoreHistory(false);
        }
      } catch (err) {
        if (isCancelled) return;
        setErrorMsg(
          err instanceof Error ? err.message : 'Failed to load direct channel'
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

  // 2. Subscribe socket to the room & listen for live messages + typing
  useEffect(() => {
    if (!socket || !channelId) return;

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
      if (incoming.senderId === friend.id) {
        setIsFriendTyping(false);
      }
    };

    const handleTypingIndicator = (payload: TypingEventPayload) => {
      if (payload.channelId !== channelId) return;
      if (payload.userId === friend.id) {
        setIsFriendTyping(Boolean(payload.isTyping));
      }
    };

    socket.on('message.sent', handleIncomingMessage);
    socket.on('new_message', handleIncomingMessage);
    socket.on('typing_indicator', handleTypingIndicator);

    return () => {
      socket.off('message.sent', handleIncomingMessage);
      socket.off('new_message', handleIncomingMessage);
      socket.off('typing_indicator', handleTypingIndicator);
    };
  }, [socket, channelId, friend.id]);

  // Auto-scroll to newest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isFriendTyping]);

  const stopTypingSignal = useCallback(() => {
    if (!socket || !channelId || !isTypingEmittedRef.current) return;
    socket.emit('typing_stop', { channelId, isTyping: false });
    isTypingEmittedRef.current = false;
  }, [socket, channelId]);

  const handleDraftChange = (value: string) => {
    setDraft(value);
    if (!socket || !channelId) return;

    if (!isTypingEmittedRef.current && value.trim().length > 0) {
      socket.emit('typing_start', { channelId, isTyping: true });
      isTypingEmittedRef.current = true;
    }

    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = window.setTimeout(() => {
      stopTypingSignal();
    }, 1800);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || !socket || !channelId) return;

    socket.emit('send_message', {
      channelId,
      content,
    });

    setDraft('');
    stopTypingSignal();
  };

  const handleLoadEarlier = async () => {
    if (!channelId || isLoadingOlder || !hasMoreHistory) return;
    setIsLoadingOlder(true);
    try {
      const nextPage = page + 1;
      const older = await dmService.getChannelMessages(channelId, nextPage, 25);
      if (older.length === 0) {
        setHasMoreHistory(false);
        return;
      }
      setPage(nextPage);
      setMessages((prev) => {
        const existingIds = new Set(prev.map((m) => m.id));
        const uniqueOlder = older.filter((m) => !existingIds.has(m.id));
        return [...uniqueOlder, ...prev];
      });
    } finally {
      setIsLoadingOlder(false);
    }
  };

  return (
    <section className="flex flex-1 flex-col bg-[#080C14]">
      {/* Top Conversation Bar */}
      <header className="flex items-center justify-between border-b border-slate-800 bg-[#0B1120] px-4 py-3">
        <div className="flex items-center gap-3">
          {onBackMobile && (
            <button
              type="button"
              onClick={onBackMobile}
              className="rounded-lg border border-slate-800 p-1.5 text-slate-300 md:hidden"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}

          <div className="relative">
            {friend.avatarUrl ? (
              <img
                src={friend.avatarUrl}
                alt={friend.username}
                className="h-9 w-9 rounded-lg border border-slate-700 object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 font-mono text-xs font-bold text-cyan-400">
                {friend.username.slice(0, 2).toUpperCase()}
              </div>
            )}
            <span
              className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#0B1120] ${
                isOnline ? 'bg-emerald-400' : 'bg-slate-600'
              }`}
            />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-slate-100">
                {friend.username}
              </h3>
              <span className="inline-flex items-center gap-1 rounded-md border border-cyan-500/25 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan-400">
                <Lock className="h-2.5 w-2.5" />
                DIRECT
              </span>
            </div>
            <p className="font-mono text-[10px] text-slate-400">
              {isOnline ? 'ONLINE • WSS ENCRYPTED' : 'OFFLINE • STORE & FORWARD'}
            </p>
          </div>
        </div>

        <div className="hidden items-center gap-1.5 font-mono text-[10px] text-slate-400 sm:flex">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          <span>{isConnected ? 'CHANNEL LOCKED' : 'RECONNECTING...'}</span>
        </div>
      </header>

      {/* Message Feed */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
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
            {hasMoreHistory && messages.length >= 10 && (
              <div className="flex justify-center pb-2">
                <button
                  type="button"
                  disabled={isLoadingOlder}
                  onClick={() => void handleLoadEarlier()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-[#0F172A] px-3 py-1 text-[11px] font-medium text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-300 disabled:opacity-50"
                >
                  {isLoadingOlder ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <History className="h-3 w-3" />
                  )}
                  Load earlier transmissions
                </button>
              </div>
            )}

            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <p className="text-xs font-medium text-slate-300">
                  Direct channel established with {friend.username}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Messages are persisted to audit logs and delivered over WSS.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isOwn = msg.senderId === currentUser.id;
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

            {/* Bouncing Typing Indicator */}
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

            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSendMessage}
        className="border-t border-slate-800 bg-[#0B1120] p-3"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            disabled={!channelId || !isConnected}
            onChange={(e) => handleDraftChange(e.target.value)}
            placeholder={
              isConnected
                ? `Transmit encrypted message to ${friend.username}...`
                : 'Connecting to WebSocket gateway...'
            }
            className="flex-1 rounded-xl border border-slate-800 bg-[#080C14] px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 transition focus:border-cyan-500/60 focus:outline-none disabled:opacity-50"
          />

          <button
            type="submit"
            disabled={!draft.trim() || !channelId || !isConnected}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/20 px-4 py-2.5 text-xs font-semibold text-cyan-300 ring-1 ring-cyan-500/50 transition hover:bg-cyan-500/30 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
            Send
          </button>
        </div>
      </form>
    </section>
  );
}