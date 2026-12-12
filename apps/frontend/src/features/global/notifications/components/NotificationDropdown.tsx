import { useMemo, useState } from 'react';
import { BellOff, CheckCheck, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { AppNotification } from '../types/notification.types';
import { groupNotifications } from '../utils/groupNotifications';
import { NotificationItem } from './NotificationItem';
import { markAllWithFeedback, type MarkNotificationAsRead } from '../utils/markNotificationsAsRead';
import { useNotificationWorkspaceNames } from '../hooks/useNotificationWorkspaceNames';
import { useNotificationClock } from '../hooks/useNotificationClock';

interface NotificationDropdownProps {
  notifications: AppNotification[];
  onMarkAsRead: MarkNotificationAsRead;
  onClose: () => void;
}

export function NotificationDropdown({
  notifications,
  onMarkAsRead,
  onClose,
}: NotificationDropdownProps) {
  const navigate = useNavigate();
  const [isClearingAll, setIsClearingAll] = useState(false);
  const workspaceNamesById = useNotificationWorkspaceNames();
  const now = useNotificationClock();

  const groupedNotifications = useMemo(
    () => groupNotifications(notifications),
    [notifications],
  );

  const handleClearAll = async () => {
    if (notifications.length === 0 || isClearingAll) return;
    setIsClearingAll(true);
    try {
      await markAllWithFeedback(notifications.map((item) => item.id), onMarkAsRead);
    } finally {
      setIsClearingAll(false);
    }
  };

  return (
    <div className="absolute right-0 z-50 mt-2.5 w-96 max-w-[calc(100vw-2rem)] overflow-hidden rounded-[14px] border border-white/[0.12] bg-dropdown shadow-[0_24px_60px_#02030fcc]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border bg-card px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-text">
            Notifications
          </span>
          {groupedNotifications.length > 0 && (
            <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary-light">
              {groupedNotifications.length}
            </span>
          )}
        </div>

        {notifications.length > 0 && (
          <button
            type="button"
            disabled={isClearingAll}
            onClick={() => void handleClearAll()}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-text-muted transition-colors hover:bg-white/[0.05] hover:text-primary-light disabled:opacity-50"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark all read
          </button>
        )}
      </div>

      {/* Body */}
      <div className="max-h-96 overflow-y-auto">
        {groupedNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <BellOff className="h-7 w-7 text-text-faint" />
            <p className="mt-2.5 text-sm font-medium text-text-soft">
              All caught up
            </p>
            <p className="mt-1 text-xs text-text-hint">
              New messages, friend requests, and alerts appear here in real time.
            </p>
          </div>
        ) : (
          groupedNotifications.map((item) => (
            <NotificationItem
              key={item.id}
              notification={item}
              workspaceNamesById={workspaceNamesById}
              now={now}
              onMarkAsRead={onMarkAsRead}
              onClose={onClose}
            />
          ))
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-border bg-card px-4 py-2.5">
        <button
          type="button"
          onClick={() => {
            onClose();
            navigate('/notifications');
          }}
          className="flex w-full items-center justify-center gap-1.5 text-xs font-medium text-text-muted transition-colors hover:text-primary-light"
        >
          <span>View full notification center</span>
          <ExternalLink className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
