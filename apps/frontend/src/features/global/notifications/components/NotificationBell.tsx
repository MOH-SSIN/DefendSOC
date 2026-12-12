import { useCallback, useEffect, useRef } from 'react';
import { Bell } from 'lucide-react';
import { useSocket } from '@/hooks/useSocket';
import { NotificationDropdown } from './NotificationDropdown';

export function NotificationBell() {
  const {
    notifications,
    notificationBadgeCount,
    openNotificationPanel,
    setNotificationPanelOpen,
    isConnected,
    markNotificationAsRead,
  } = useSocket();
  const isOpen = openNotificationPanel === 'bell';
  const containerRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setNotificationPanelOpen('bell', false), [setNotificationPanelOpen]);

  useEffect(() => close, [close]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        close();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [close, isOpen]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={`Toggle notifications${notificationBadgeCount > 0 ? `, ${notificationBadgeCount} new` : ''}`}
        aria-expanded={isOpen}
        onClick={() => setNotificationPanelOpen('bell', !isOpen)}
        className={`relative flex h-9 w-9 items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
          isOpen
            ? 'border-primary-border/50 bg-primary/15 text-primary-light'
            : 'border-border bg-card text-text-muted hover:border-white/20 hover:text-text'
        }`}
      >
        <Bell className="h-4 w-4" />

        {notificationBadgeCount > 0 ? (
          <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white ring-2 ring-topbar">
            {notificationBadgeCount > 9 ? '9+' : notificationBadgeCount}
          </span>
        ) : (
          <span
            className={`absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full ${
              isConnected ? 'bg-success' : 'bg-warning'
            }`}
          />
        )}
      </button>

      {isOpen && (
        <NotificationDropdown
          notifications={notifications}
          onMarkAsRead={markNotificationAsRead}
          onClose={close}
        />
      )}
    </div>
  );
}
