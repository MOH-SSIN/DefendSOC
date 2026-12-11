import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { History, Loader2, MessageSquare, ShieldCheck, Terminal } from 'lucide-react';
import Button from '@/components/ui/Button';
import { useWorkspace } from '@/hooks/useWorkspace';
import ViewProfileButton from '@/features/global/components/ViewProfileButton';
import UserAvatar from '@/components/ui/UserAvatar';
import WorkspaceRoleBadge from '@/features/workspace/components/WorkspaceRoleBadge';
import type { WorkspaceChatMessage } from '../types/chat.types';

const messageTime = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
});
const messageDay = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
});

function localDayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function dayLabel(date: Date) {
  const today = new Date();
  if (localDayKey(date) === localDayKey(today)) return 'Today';

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (localDayKey(date) === localDayKey(yesterday)) return 'Yesterday';
  return messageDay.format(date);
}

function MessageContent({ content, own }: { content: string; own: boolean }) {
  const parts = content.split(/```([\s\S]*?)```/g);

  if (parts.length === 1) {
    return (
      <p className="whitespace-pre-wrap break-words text-base leading-7 font-normal">
        {content}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {parts.map((part, index) => {
        if (index % 2 === 0) {
          return part.trim() ? (
            <p key={`text-${index}`} className="whitespace-pre-wrap break-words text-base leading-7 font-normal">
              {part.trim()}
            </p>
          ) : null;
        }

        const firstNewline = part.indexOf('\n');
        const firstLine = firstNewline >= 0 ? part.slice(0, firstNewline).trim() : '';
        const hasLanguage = /^[a-zA-Z0-9+#.-]+$/.test(firstLine);
        const code = hasLanguage ? part.slice(firstNewline + 1) : part;

        return (
          <pre
            key={`code-${index}`}
            className={`max-w-full overflow-x-auto rounded-2xl border px-4 py-3 font-mono text-[13px] leading-6 ${own
              ? 'border-white/15 bg-[#0a1b37]/70 text-cyan-100'
              : 'border-cyan-500/15 bg-[#070d17] text-cyan-300'
              }`}
          >
            <code>{code.trimEnd()}</code>
          </pre>
        );
      })}
    </div>
  );
}

export default function ChatMessages({
  messages,
  currentUserId,
  onlineUsers,
  conversationTitle,
  conversationDescription,
  channelLabel,
  hasEarlier,
  loadingEarlier,
  onLoadEarlier,
  onReadThrough,
}: {
  messages: WorkspaceChatMessage[];
  currentUserId: string | undefined;
  onlineUsers: Set<string>;
  conversationTitle: string;
  conversationDescription: string;
  channelLabel: string;
  hasEarlier: boolean;
  loadingEarlier: boolean;
  onLoadEarlier: () => void;
  onReadThrough?: (messageId: string) => Promise<void> | void;
}) {
  const workspace = useWorkspace();
  const feed = useRef<HTMLDivElement>(null);
  const followNewest = useRef(true);
  const lastReportedReadId = useRef<string | undefined>(undefined);
  const anchor = useRef<{ firstId: string | undefined; height: number; top: number } | null>(null);

  const reportLatestAsRead = useCallback(() => {
    if (
      !followNewest.current ||
      !onReadThrough ||
      document.visibilityState !== 'visible' ||
      !document.hasFocus()
    ) return;
    const messageId = messages[messages.length - 1]?.id;
    if (!messageId || lastReportedReadId.current === messageId) return;

    lastReportedReadId.current = messageId;
    void Promise.resolve(onReadThrough(messageId)).catch(() => {
      if (lastReportedReadId.current === messageId) lastReportedReadId.current = undefined;
    });
  }, [messages, onReadThrough]);

  useEffect(() => {
    const reportWhenActive = () => reportLatestAsRead();
    window.addEventListener('focus', reportWhenActive);
    document.addEventListener('visibilitychange', reportWhenActive);
    return () => {
      window.removeEventListener('focus', reportWhenActive);
      document.removeEventListener('visibilitychange', reportWhenActive);
    };
  }, [reportLatestAsRead]);

  useLayoutEffect(() => {
    const container = feed.current;
    if (!container) return;
    const observer = new ResizeObserver(() => {
      if (followNewest.current && !anchor.current) {
        container.scrollTop = container.scrollHeight;
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const container = feed.current;
    if (!container) return;
    const restoredHistoryAnchor = Boolean(
      anchor.current && anchor.current.firstId !== messages[0]?.id,
    );
    if (restoredHistoryAnchor && anchor.current) {
      container.scrollTop = anchor.current.top + container.scrollHeight - anchor.current.height;
      anchor.current = null;
    } else if (followNewest.current) {
      container.scrollTop = container.scrollHeight;
    }
    if (!loadingEarlier) anchor.current = null;
    if (!restoredHistoryAnchor) reportLatestAsRead();
  }, [messages, loadingEarlier, reportLatestAsRead]);

  return (
    <div
      ref={feed}
      onScroll={(event) => {
        const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
        followNewest.current = scrollHeight - scrollTop - clientHeight < 80;
        reportLatestAsRead();
      }}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#080c14] px-4 py-5 sm:px-7 sm:py-7"
    >
      <section aria-labelledby="conversation-intro-title" className="mx-auto flex max-w-3xl flex-col items-center px-3 pb-12 pt-7 text-center sm:pb-16 sm:pt-10">
        <span className="mb-6 grid size-20 place-items-center rounded-[26px] border border-primary/25 bg-primary/[0.08] text-blue-400 shadow-[0_12px_40px_rgba(37,99,235,0.08)] sm:size-24">
          <ShieldCheck size={42} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <h2 id="conversation-intro-title" className="text-2xl font-semibold tracking-tight text-slate-100 sm:text-[30px]">
          {conversationTitle}
        </h2>
        <p className="mt-3 max-w-2xl text-base leading-7 text-slate-500 sm:text-[17px]">
          {conversationDescription}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex min-h-12 items-center gap-2.5 rounded-full border border-blue-500/20 bg-[#0b1423] px-5 text-[11px] font-semibold tracking-[0.16em] text-blue-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.025)] sm:px-6 sm:text-xs">
            <Terminal size={15} aria-hidden="true" />
            {channelLabel}
          </span>
        </div>
      </section>

      {hasEarlier && (
        <div className="mx-auto mb-5 flex max-w-6xl justify-center">
          <Button
            variant="secondary"
            disabled={loadingEarlier}
            onClick={() => {
              const container = feed.current;
              if (container) {
                anchor.current = { firstId: messages[0]?.id, height: container.scrollHeight, top: container.scrollTop };
              }
              onLoadEarlier();
            }}
            className="rounded-full border-white/[0.08] bg-white/[0.025] px-4 text-xs font-medium enabled:hover:border-primary/40"
          >
            {loadingEarlier ? (
              <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <History size={14} aria-hidden="true" />
            )}
            {loadingEarlier ? 'Loading history…' : 'Load earlier messages'}
          </Button>
        </div>
      )}

      {messages.length === 0 ? (
        <div className="grid min-h-44 place-content-center justify-items-center gap-2 pb-8 text-center">
          <span className="mb-1 grid size-11 place-items-center rounded-2xl border border-primary/15 bg-primary/[0.06] text-blue-300">
            <MessageSquare size={19} aria-hidden="true" />
          </span>
          <p className="text-sm font-semibold text-slate-200">No messages yet</p>
          <p className="text-sm text-slate-500">Send a message to start the conversation.</p>
        </div>
      ) : (
        <ul aria-label="Channel messages" className="mx-auto w-full max-w-6xl space-y-5 pb-8 sm:space-y-7">
          {messages.map((message, index) => {
            const date = new Date(message.createdAt);
            const previous = messages[index - 1];
            const showDay = !previous || localDayKey(date) !== localDayKey(new Date(previous.createdAt));
            const isOwn = message.senderId === currentUserId;

            return (
              <li key={message.id}>
                {showDay && (
                  <div className="mb-6 flex items-center gap-4 px-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                    <span className="h-px flex-1 bg-white/[0.06]" aria-hidden="true" />
                    <span>{dayLabel(date)}</span>
                    <span className="h-px flex-1 bg-white/[0.06]" aria-hidden="true" />
                  </div>
                )}
                <div className={`flex items-start gap-3 sm:gap-4 ${isOwn ? 'flex-row-reverse' : ''}`}>
                  <span className="relative mt-1 shrink-0 rounded-2xl ring-2 ring-[#080c14]">
                    <UserAvatar operator={message.sender} size="md" shape="rounded" />
                    {onlineUsers.has(message.senderId) && (
                      <span
                        role="img"
                        aria-label="Online"
                        title="Online"
                        className="absolute right-0 bottom-0 size-2.5 rounded-full bg-emerald-400 ring-2 ring-[#080c14]"
                      />
                    )}
                  </span>
                  <div className={`flex min-w-0 flex-1 flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
                    <div className={`mb-2 flex max-w-full flex-wrap items-center gap-x-2.5 gap-y-1.5 ${isOwn ? 'justify-end' : ''}`}>
                      <ViewProfileButton
                        profile={message.sender}
                        workspace={message.sender.role ? { name: workspace.name, role: message.sender.role } : undefined}
                        className="text-sm font-medium text-slate-300 hover:underline [overflow-wrap:anywhere]"
                      >
                        {isOwn ? 'You' : message.sender.username}
                      </ViewProfileButton>
                      {message.sender.role && (
                        <WorkspaceRoleBadge
                          role={message.sender.role}
                          className="rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                        />
                      )}
                      <time dateTime={message.createdAt} className="text-xs tabular-nums text-slate-500">
                        {messageTime.format(date)}
                      </time>
                    </div>
                    <div className={`w-fit max-w-full rounded-[22px] border px-4 py-3 sm:px-5 sm:py-3.5 ${isOwn
                      ? 'rounded-br-md border-blue-400/30 bg-linear-to-br from-blue-500 to-blue-700 text-white shadow-[0_10px_28px_rgba(37,99,235,0.15)]'
                      : 'rounded-bl-md border-[#1a2b46] bg-[#101a2b] text-slate-200'
                      }`}>
                      <MessageContent content={message.content} own={isOwn} />
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
