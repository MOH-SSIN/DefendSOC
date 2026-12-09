import { useMemo, useState } from 'react';
import { Bell, CheckCheck, RefreshCw } from 'lucide-react';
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
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-slate-100">
              Notification Center
            </h1>
            <p className="text-xs text-slate-400">
              {unreadCount} unread security alerts, invites, and roster events
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isSyncing || isClearingAll}
            onClick={() => void handleSync()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-300 disabled:opacity-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {isSyncing ? 'Syncing…' : 'Sync'}
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              disabled={isClearingAll || isSyncing}
              onClick={() => void handleMarkAllRead()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/20 px-3 py-1.5 text-xs font-medium text-cyan-300 ring-1 ring-cyan-500/40 transition hover:bg-cyan-500/30 disabled:opacity-50"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0B1120]">
        {groupedNotifications.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-400">
            No unread notifications in your queue.
          </div>
        ) : (
          groupedNotifications.map((notification) => (
            <NotificationItem
              key={notification.id}
              notification={notification}
              workspaceNamesById={workspaceNamesById}
              now={now}
              onMarkAsRead={markNotificationAsRead}
            />
          ))
        )}
      </div>
    </div>
  );
}

export default NotificationsPage;
