import { useEffect, useId, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Check, Clock3, Loader2, MessageSquare, UserRoundMinus, UserRoundPlus, X } from 'lucide-react';
import Button from '@/components/ui/Button';
import UserAvatar from '@/components/ui/UserAvatar';
import WorkspaceRoleBadge from '@/features/workspace/components/WorkspaceRoleBadge';
import { useWorkspace } from '@/hooks/useWorkspace';
import type { WorkspaceChatMember } from '../types/chat.types';

export default function WorkspaceMemberProfileDrawer({
  member,
  isOnline,
  presenceAvailable,
  isSelf,
  isFriend,
  friendActionLabel,
  friendActionPending,
  friendActionDisabled,
  onClose,
  onFriendAction,
  onSendMessage,
}: {
  member: WorkspaceChatMember;
  isOnline: boolean;
  presenceAvailable: boolean;
  isSelf: boolean;
  isFriend: boolean;
  friendActionLabel: string;
  friendActionPending: boolean;
  friendActionDisabled: boolean;
  onClose: () => void;
  onFriendAction: () => void;
  onSendMessage: () => void;
}) {
  const { name: workspaceName } = useWorkspace();
  const titleId = useId();
  const aboutId = useId();
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  function handleKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;

    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (!focusable?.length) {
      event.preventDefault();
      return;
    }

    const first = focusable.item(0);
    const last = focusable.item(focusable.length - 1);
    if (!first || !last) return;

    if (!dialogRef.current?.contains(document.activeElement) || document.activeElement === dialogRef.current) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const online = presenceAvailable && isOnline;
  const statusLabel = presenceAvailable ? (online ? 'Online' : 'Offline') : 'Presence unavailable';
  const bio = member.bio?.trim();
  const canMessage = !isSelf && isFriend;
  const isOutgoingRequest = friendActionLabel === 'Cancel friend request';
  const FriendActionIcon = isFriend ? UserRoundMinus
    : isOutgoingRequest ? Clock3
      : friendActionLabel === 'Accept friend request' ? Check : UserRoundPlus;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex justify-end bg-page/45 backdrop-blur-[1px] sm:items-start sm:p-3"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className="flex h-full max-h-full w-full flex-col overflow-hidden border-border bg-card shadow-2xl shadow-black/50 outline-none sm:h-auto sm:max-w-[400px] sm:rounded-2xl sm:border"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card-alt px-5 py-3.5 sm:px-6">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-text-secondary">Member profile</p>
            <p className="mt-0.5 truncate text-xs text-text-muted" title={workspaceName}>{workspaceName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 shrink-0 place-items-center rounded-lg border border-border text-text-muted transition-colors hover:bg-white/5 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            aria-label="Close profile"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </header>

        <div className="min-h-0 overflow-y-auto overscroll-contain">
          <div className="bg-linear-to-b from-primary/8 to-transparent px-5 py-5 sm:px-6 sm:py-6">
            <div className="flex items-center gap-4">
              <div className="shrink-0 rounded-full ring-1 ring-primary/30" aria-hidden="true">
                <UserAvatar operator={member} size="lg" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <h2 id={titleId} className="text-xl leading-tight font-semibold tracking-tight text-text [overflow-wrap:anywhere]">
                    {member.username}
                  </h2>
                  {isSelf && <span className="text-xs text-text-muted">You</span>}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <WorkspaceRoleBadge role={member.role} />
                  <span className={`inline-flex items-center gap-1.5 text-xs ${online ? 'text-success' : 'text-text-muted'}`}>
                    <span className={`size-1.5 rounded-full ${online ? 'bg-success' : 'bg-text-faint'}`} aria-hidden="true" />
                    {statusLabel}
                  </span>
                </div>
              </div>
            </div>

            {!isSelf && (
              <div className={`mt-5 grid gap-2.5 ${canMessage ? 'grid-cols-2' : ''}`}>
                {canMessage && (
                  <Button variant="primary" onClick={onSendMessage} className="min-h-10 min-w-0 px-2.5 text-xs sm:text-sm">
                    <MessageSquare size={15} className="shrink-0" aria-hidden="true" />
                    Message
                  </Button>
                )}
                <Button
                  variant={canMessage || isOutgoingRequest ? 'secondary' : 'primary'}
                  disabled={friendActionDisabled}
                  aria-busy={friendActionPending}
                  onClick={onFriendAction}
                  className={`min-h-10 min-w-0 px-2.5 text-xs sm:text-sm ${isFriend ? 'enabled:hover:text-danger-text' : ''}`}
                >
                  {friendActionPending
                    ? <Loader2 size={15} className="shrink-0 motion-safe:animate-spin" aria-hidden="true" />
                    : <FriendActionIcon size={15} className="shrink-0" aria-hidden="true" />}
                  {friendActionLabel}
                </Button>
              </div>
            )}
          </div>

          <section aria-labelledby={aboutId} className="border-t border-border px-5 pt-4 pb-5 sm:px-6 sm:pb-6">
            <h3 id={aboutId} className="text-sm font-semibold text-text-secondary">About</h3>
            <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-wrap text-text-muted [overflow-wrap:anywhere]">
              {bio || 'No bio yet.'}
            </p>
          </section>
        </div>
      </section>
    </div>,
    document.body,
  );
}
