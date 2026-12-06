import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import NotificationFeedPage from '../pages/NotificationFeedPage';

export default function NotificationFeedDrawer({ onClose }: { onClose: () => void }) {
  const [isVisible, setIsVisible] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);
  const isClosing = useRef(false);
  const dialog = useRef<HTMLElement>(null);

  const close = useCallback(() => {
    if (isClosing.current) return;
    isClosing.current = true;
    setIsVisible(false);
    closeTimer.current = window.setTimeout(onClose, 220);
  }, [onClose]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setIsVisible(true));
    dialog.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusableElements = dialog.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusableElements?.length) {
        event.preventDefault();
        return;
      }

      const first = focusableElements.item(0);
      const last = focusableElements.item(focusableElements.length - 1);
      if (!first || !last) return;
      if (!dialog.current?.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', handleKeyDown);
      if (closeTimer.current !== undefined) window.clearTimeout(closeTimer.current);
      document.getElementById('all-notifications-trigger')?.focus();
    };
  }, [close]);

  return createPortal(
    <div className="fixed inset-y-0 left-[250px] right-0 z-50 max-[860px]:left-[72px]">
      <button
        type="button"
        aria-label="Close notifications panel"
        onClick={close}
        className={`absolute inset-0 cursor-default bg-[#050814]/55 backdrop-blur-[3px] transition-opacity duration-200 motion-reduce:transition-none ${isVisible ? 'opacity-100' : 'opacity-0'}`}
      />
      <section
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-label="All Notifications"
        tabIndex={-1}
        className={`absolute inset-y-0 right-0 flex w-full max-w-[1040px] flex-col border-l border-border bg-page shadow-2xl shadow-black/50 transition-transform duration-200 ease-out motion-reduce:transition-none ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <button
          type="button"
          onClick={close}
          aria-label="Close notifications panel"
          className="absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-lg border border-border bg-card text-text-muted transition-colors hover:border-primary/30 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:right-6 sm:top-6"
        >
          <X size={17} aria-hidden="true" />
        </button>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-6 sm:px-7 sm:py-8">
          <NotificationFeedPage onNavigate={close} />
        </div>
      </section>
    </div>,
    document.body,
  );
}
