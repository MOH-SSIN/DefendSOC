import { useMemo, useState } from 'react';
import { BellOff, CheckCheck, RefreshCw } from 'lucide-react';
import Button from '@/components/ui/Button';
import { showToast } from '@/components/ui/toast';
import { useSocket } from '@/hooks/useSocket';
import { NotificationItem } from '../components/NotificationItem';
import { groupNotifications } from '../utils/groupNotifications';
import { markAllWithFeedback } from '../utils/markNotificationsAsRead';
import { useNotificationWorkspaceNames } from '../hooks/useNotificationWorkspaceNames';
import { useNotificationClock } from '../hooks/useNotificationClock';

function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    markNotificationAsRead,
    refreshNotifications,
  } = useSocket();
  const [isClearingAll, setIsClearingAll] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const workspaceNamesById = useNotificationWorkspaceNames();
  const now = useNotificationClock();

  const groupedNotifications = useMemo(
    () => groupNotifications(notifications),
    [notifications],
  );

  const handleMarkAllRead = async () => {
    if (notifications.length === 0 || isClearingAll) return;
    setIsClearingAll(true);
    try {
      await markAllWithFeedback(notifications.map((item) => item.id), markNotificationAsRead);
    } finally {
      setIsClearingAll(false);
    }
  };

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      if (await refreshNotifications()) {
        showToast.success('Notifications synced.');
      } else {
        showToast.error('Could not sync notifications.', 'notification-sync');
      }
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <section className="w-full min-w-0 space-y-6" aria-labelledby="notification-center-heading">
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 id="notification-center-heading" className="mt-1 mb-1.5 text-[28px] leading-tight font-bold tracking-tight text-text sm:text-[34px]">
            Notification Center
          </h1>
          <p className="text-text-muted tabular-nums">
            {unreadCount} unread {unreadCount === 1 ? 'notification' : 'notifications'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:mt-1">
          <Button
            variant="secondary"
            disabled={isSyncing || isClearingAll}
            onClick={() => void handleSync()}
            className="min-h-10 bg-card px-4"
          >
            <RefreshCw size={16} aria-hidden="true" className={isSyncing ? 'motion-safe:animate-spin' : undefined} />
            {isSyncing ? 'Syncing…' : 'Sync'}
          </Button>

          {unreadCount > 0 && (
            <Button
              variant="accent"
              disabled={isClearingAll || isSyncing}
              onClick={() => void handleMarkAllRead()}
              className="min-h-10 px-4"
            >
              <CheckCheck size={16} aria-hidden="true" />
              Mark all read
            </Button>
          )}
        </div>
      </header>

      {groupedNotifications.length === 0 ? (
        <div className="grid justify-items-center gap-2 rounded-2xl border border-dashed border-primary-border/35 bg-card/50 px-4 py-12 text-center">
          <BellOff size={22} className="text-primary-light" aria-hidden="true" />
          <p className="text-sm font-medium text-text-muted">No unread notifications.</p>
        </div>
      ) : (
        <ul aria-label="Unread notifications" className="w-full divide-y divide-border overflow-hidden rounded-2xl border border-border bg-linear-to-b from-[#0d0e29] to-card">
          {groupedNotifications.map((notification) => (
            <li key={notification.id} className="min-w-0">
              <NotificationItem
                variant="page"
                notification={notification}
                workspaceNamesById={workspaceNamesById}
                now={now}
                onMarkAsRead={markNotificationAsRead}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default NotificationsPage;
