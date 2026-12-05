import { useLayoutEffect, useRef } from 'react';
import { History, Loader2, MessageSquare } from 'lucide-react';
import Button from '@/components/ui/Button';
import UserAvatar from '@/components/ui/UserAvatar';
import WorkspaceRoleBadge from '@/features/workspace/components/WorkspaceRoleBadge';
import type { WorkspaceChatMessage } from '../types/chat.types';

const messageTime = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });
const messageDay = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

export default function ChatMessages({
  messages,
  currentUserId,
  hasEarlier,
  loadingEarlier,
  onLoadEarlier,
}: {
  messages: WorkspaceChatMessage[];
  currentUserId: string | undefined;
  hasEarlier: boolean;
  loadingEarlier: boolean;
  onLoadEarlier: () => void;
}) {
  const feed = useRef<HTMLDivElement>(null);
  const followNewest = useRef(true);
  const anchor = useRef<{ firstId: string | undefined; height: number; top: number } | null>(null);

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
    if (anchor.current && anchor.current.firstId !== messages[0]?.id) {
      container.scrollTop = anchor.current.top + container.scrollHeight - anchor.current.height;
      anchor.current = null;
    } else if (followNewest.current) {
      container.scrollTop = container.scrollHeight;
    }
    if (!loadingEarlier) anchor.current = null;
  }, [messages, loadingEarlier]);

  return (
    <div
      ref={feed}
      onScroll={(event) => {
        const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
        followNewest.current = scrollHeight - scrollTop - clientHeight < 80;
      }}
      className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 py-4 sm:px-5"
    >
      {hasEarlier && (
        <div className="flex justify-center">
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
            className="rounded-full bg-card px-3.5 text-xs font-medium enabled:hover:border-primary/40"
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
        <div className="grid min-h-full place-content-center justify-items-center gap-2 text-center">
          <span className="mb-1 grid size-11 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary-text">
            <MessageSquare size={19} aria-hidden="true" />
          </span>
          <p className="text-sm font-semibold text-text">No messages yet</p>
          <p className="text-sm text-text-muted">Send a message to start the conversation.</p>
        </div>
      ) : (
        <ul aria-label="Channel messages" className="space-y-1">
          {messages.map((message, index) => {
            const role = message.sender.role;
            const date = new Date(message.createdAt);
            const day = messageDay.format(date);
            const previous = messages[index - 1];
            const showDay = !previous || day !== messageDay.format(new Date(previous.createdAt));
            const isOwn = message.senderId === currentUserId;

            return (
              <li key={message.id}>
                {showDay && (
                  <div className="flex items-center gap-3 px-2 py-3 text-xs font-medium text-text-muted">
                    <span className="h-px flex-1 bg-border" aria-hidden="true" />
                    <span>{day}</span>
                    <span className="h-px flex-1 bg-border" aria-hidden="true" />
                  </div>
                )}
                <div className={`flex items-start gap-3 rounded-xl border px-2.5 py-2.5 sm:px-3 ${
                  isOwn ? 'border-primary/15 bg-primary/[0.06]' : 'border-transparent hover:bg-white/[0.025]'
                }`}>
                  <UserAvatar operator={message.sender} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-sm font-semibold text-text [overflow-wrap:anywhere]">{message.sender.username}</span>
                      {role && <WorkspaceRoleBadge role={role} />}
                      <time dateTime={message.createdAt} className="text-xs tabular-nums text-text-muted">
                        {messageTime.format(date)}
                      </time>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap text-text [overflow-wrap:anywhere]">{message.content}</p>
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
