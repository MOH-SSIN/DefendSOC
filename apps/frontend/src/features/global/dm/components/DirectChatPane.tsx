import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  History,
  Loader2,
  Lock,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useSocket } from '@/hooks/useSocket';
import { dmService } from '../services/friends-dms.service';
import type { ChatMessage, OperatorProfile } from '../types/friends-dms.types';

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
  const [hasMoreHistory, setHasMoreHistory] = useState(true);
  const [isFriendTyping, setIsFriendTyping] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const isTypingEmittedRef = useRef(false);

  // 1. Hydrate DM channel & initial 30 messages via REST
  useEffect(() => {
    let isCancelled = false;

    async function initChannel() {
      setIsLoadingChannel(true);
      setErrorMsg(null);
      setChannelId(null);
      setMessages([]);
      setHasMoreHistory(true);
      setIsFriendTyping(false);

      try {
        const session = await dmService.openGlobalDmChannel(friend.id);
        if (isCancelled) return;
        setChannelId(session.channelId);
        setMessages(session.messages);
        if (session.messages.length < 30) {
          setHasMoreHistory(false);
        }
      } catch (err) {
        if (isCancelled) return;
        setErrorMsg(
          err instanceof Error ? err.message : 'Failed to load direct channel',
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

  // 2. Listen for live messages & typing indicators on this channel
  useEffect(() => {
    if (!socket || !channelId) return;

    const handleIncomingMessage = (incoming: ChatMessage) => {
      if (incoming.channelId !== channelId) return;
      setMessages((prev) => {
        if (prev.some((m) => m.id === incoming.id)) return prev;
        return [...prev, incoming];
      });
      const senderId = incoming.senderId ?? incoming.sender?.id;
      if (senderId === friend.id) {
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
    socket.on('typing_indicator', handleTypingIndicator);

    return () => {
      socket.off('message.sent', handleIncomingMessage);
      socket.off('typing_indicator', handleTypingIndicator);
    };
  }, [socket, channelId, friend.id]);

  // 3. Auto-scroll on new message or typing indicator
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isFriendTyping]);

  // 4. Cursor pagination: load older messages above oldest visible message
  const handleLoadOlder = async () => {
    if (!channelId || isLoadingOlder || !hasMoreHistory || messages.length === 0)
      return;

    const oldestCursor = messages[0].id;
    setIsLoadingOlder(true);
    try {
      const older = await dmService.getOlderMessages(
        channelId,
        oldestCursor,
        30,
      );
      if (older.length < 30) {
        setHasMoreHistory(false);
      }
      if (older.length > 0) {
        setMessages((prev) => {
          const existingIds = new Set(prev.map((m) => m.id));
          const uniqueOlder = older.filter((m) => !existingIds.has(m.id));
          return [...uniqueOlder, ...prev];
        });
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not load older messages',
      );
    } finally {
      setIsLoadingOlder(false);
    }
  };

  // 5. Debounced typing_start / typing_stop emitter
  const stopTypingSignal = useCallback(() => {
    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    if (socket && channelId && isTypingEmittedRef.current) {
      socket.emit('typing_stop', { channelId, isTyping: false });
      isTypingEmittedRef.current = false;
    }
  }, [socket, channelId]);

  useEffect(() => {
    return () => stopTypingSignal();
  }, [stopTypingSignal]);

  const handleDraftChange = (value: string) => {
    setDraft(value);
    if (!socket || !channelId) return;

    if (value.trim().length > 0 && !isTypingEmittedRef.current) {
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

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || !socket || !channelId) return;

    stopTypingSignal();
    setDraft('');

    socket.emit(
      'send_message',
      { channelId, content },
      (ack?: { success?: boolean; message?: ChatMessage; error?: string }) => {
        if (ack?.success && ack.message) {
          setMessages((prev) =>
            prev.some((m) => m.id === ack.message!.id)
              ? prev
              : [...prev, ack.message!],
          );
        } else if (ack?.error) {
          setErrorMsg(ack.error);
        }
      },
    );
  };

  return (
    <section className="flex flex-1 flex-col bg-[#080C14]">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-800 bg-[#0B1120] px-4 py-3">
        <div className="flex items-center gap-3">
          {onBackMobile && (
            <button
              type="button"
              onClick={onBackMobile}
              className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800 md:hidden"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div className="relative">
            <img
              src={
                friend.avatarUrl ||
                `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(friend.username)}`
              }
              alt={friend.username}
              className="h-9 w-9 rounded-full border border-slate-700 bg-slate-900 object-cover"
            />
            <span
              className={`absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full ring-2 ring-[#0B1120] ${
                isOnline ? 'bg-emerald-400' : 'bg-slate-500'
              }`}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-slate-100">
                {friend.username}
              </h3>
              <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
            </div>
            <p className="text-xs text-slate-400">
              {isFriendTyping
                ? 'Typing...'
                : isOnline
                  ? 'Encrypted link active'
                  : 'Offline'}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/20 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-300">
          <Lock className="h-3 w-3" />
          {isConnected ? 'WSS Live' : 'Reconnecting'}
        </span>
      </header>

      {/* Message Feed */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {isLoadingChannel ? (
          <div className="flex h-full items-center justify-center text-slate-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-cyan-400" />
            Establishing secure channel...
          </div>
        ) : errorMsg ? (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            {errorMsg}
          </div>
        ) : (
          <>
            {hasMoreHistory && messages.length > 0 && (
              <div className="flex justify-center pb-2">
                <button
                  type="button"
                  onClick={handleLoadOlder}
                  disabled={isLoadingOlder}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900/80 px-3 py-1 text-xs text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300 disabled:opacity-50"
                >
                  {isLoadingOlder ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <History className="h-3.5 w-3.5" />
                  )}
                  Load older messages
                </button>
              </div>
            )}

            {messages.map((msg) => {
              const senderId = msg.senderId ?? msg.sender?.id;
              const isMine = senderId === currentUser.id;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                      isMine
                        ? 'bg-cyan-600 text-white'
                        : 'border border-slate-800 bg-[#0F172A] text-slate-100'
                    }`}
                  >
                    <p className="break-words">{msg.content}</p>
                    <span
                      className={`mt-1 block text-[10px] ${
                        isMine ? 'text-cyan-100/80' : 'text-slate-400'
                      }`}
                    >
                      {formatMessageTime(msg.createdAt)}
                    </span>
                  </div>
                </div>
              );
            })}

            {isFriendTyping && (
              <div className="flex items-center gap-1.5 text-xs text-cyan-400">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-400" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-400 [animation-delay:150ms]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-400 [animation-delay:300ms]" />
                <span className="ml-1">{friend.username} is typing</span>
              </div>
            )}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={handleSend}
        className="flex items-center gap-2 border-t border-slate-800 bg-[#0B1120] p-3"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => handleDraftChange(e.target.value)}
          placeholder={`Message ${friend.username}...`}
          disabled={!channelId || !isConnected}
          maxLength={2000}
          className="flex-1 rounded-xl border border-slate-700 bg-[#080C14] px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!draft.trim() || !channelId || !isConnected}
          className="inline-flex items-center justify-center rounded-xl bg-cyan-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}