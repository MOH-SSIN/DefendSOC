import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Check, Clock3, Loader2, MessageSquare, UserRoundMinus, UserRoundPlus, X } from 'lucide-react';
import Button from '@/components/ui/Button';
import UserAvatar from '@/components/ui/UserAvatar';
import WorkspaceRoleBadge from '@/features/workspace/components/WorkspaceRoleBadge';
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

  const statusLabel = !presenceAvailable
    ? 'Presence unavailable'
    : isOnline
      ? 'Online'
      : 'Offline';

  return createPortal((
    <div className="fixed inset-0 z-[70] flex justify-end">
      <button
        type="button"
        aria-label={`Close ${member.username}'s profile`}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-[#050814]/60 backdrop-blur-[3px]"
      />
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="workspace-member-profile-title"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className="relative flex h-full w-full max-w-[420px] flex-col border-l border-border bg-card shadow-2xl shadow-black/50 outline-none"
      >
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-border px-5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-faint">Workspace member</p>
            <h2 id="workspace-member-profile-title" className="text-sm font-semibold text-text">Profile</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-lg text-text-muted transition hover:bg-white/[0.06] hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            aria-label="Close profile"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="border-b border-border bg-[radial-gradient(ellipse_at_top,rgba(59,130,246,0.13),transparent_70%)] px-6 pb-6 pt-8">
            <div className="relative inline-flex rounded-full ring-2 ring-primary/45 ring-offset-4 ring-offset-card">
              <UserAvatar operator={member} size="lg" shape="rounded" />
              <span
                className={`absolute bottom-0 right-0 size-3.5 rounded-full border-2 border-card ${
                  !presenceAvailable ? 'bg-slate-500' : isOnline ? 'bg-emerald-400' : 'bg-slate-600'
                }`}
                aria-hidden="true"
              />
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <h3 className="max-w-full truncate text-xl font-semibold tracking-tight text-text" title={member.username}>
                {member.username}
              </h3>
            </div>
          </div>

          <div className="space-y-6 px-6 py-6">
            <section aria-labelledby="member-about-heading">
              <h4 id="member-about-heading" className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-faint">About</h4>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-text-muted">
                {member.bio?.trim() || 'This member has not added a bio yet.'}
              </p>
            </section>

            <section aria-labelledby="member-workspace-heading" className="rounded-xl border border-border bg-page/60 p-4">
              <h4 id="member-workspace-heading" className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-faint">Workspace</h4>
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-sm text-text-muted">Role</span>
                <WorkspaceRoleBadge role={member.role} />
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-sm text-text-muted">Status</span>
                <span className="text-sm font-medium text-text">{statusLabel}</span>
              </div>
            </section>
          </div>
        </div>

        {!isSelf && (
          <footer className="grid shrink-0 gap-2 border-t border-border bg-card px-5 py-4 sm:grid-cols-2">
            <Button
              variant="primary"
              disabled={!isFriend}
              onClick={onSendMessage}
              title={isFriend ? 'Open your private conversation' : 'Add this member as a friend to start a private conversation'}
              className="w-full"
            >
              <MessageSquare size={15} aria-hidden="true" />
              Message
            </Button>
            <Button
              variant="secondary"
              disabled={friendActionDisabled}
              onClick={onFriendAction}
              className="w-full"
            >
              {friendActionPending ? (
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
              ) : isFriend ? (
                <UserRoundMinus size={15} aria-hidden="true" />
              ) : friendActionLabel === 'Accept friend request' ? (
                <Check size={15} aria-hidden="true" />
              ) : friendActionLabel === 'Cancel friend request' ? (
                <Clock3 size={15} aria-hidden="true" />
              ) : (
                <UserRoundPlus size={15} aria-hidden="true" />
              )}
              {friendActionLabel}
            </Button>
          </footer>
        )}
        {isSelf && (
          <footer className="shrink-0 border-t border-border px-5 py-4 text-center text-xs text-text-faint">
            This is your workspace profile.
          </footer>
        )}
      </section>
    </div>
  ), document.body);
}
