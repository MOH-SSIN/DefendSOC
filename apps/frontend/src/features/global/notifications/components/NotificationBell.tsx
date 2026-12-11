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
        className={`relative flex h-9 w-9 items-center justify-center rounded-lg border transition ${
          isOpen
            ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.2)]'
            : 'border-slate-800 bg-[#0F172A] text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300'
        }`}
      >
        <Bell className="h-4 w-4" />

        {notificationBadgeCount > 0 ? (
          <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[10px] font-bold text-white shadow-[0_0_10px_rgba(244,63,94,0.75)]">
            {notificationBadgeCount > 9 ? '9+' : notificationBadgeCount}
          </span>
        ) : (
          <span
            className={`absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full ${
              isConnected ? 'bg-cyan-400' : 'bg-amber-400'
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
