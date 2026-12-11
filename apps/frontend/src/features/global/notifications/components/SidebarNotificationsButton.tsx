import { Bell } from 'lucide-react';
import { useSocket } from '@/hooks/useSocket';

export default function SidebarNotificationsButton({ className }: { className: string }) {
  const { notificationBadgeCount, openNotificationPanel, setNotificationPanelOpen } = useSocket();
  const isOpen = openNotificationPanel === 'drawer';

  return (
    <button
      id="all-notifications-trigger"
      type="button"
      onClick={() => setNotificationPanelOpen('drawer', true)}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      aria-label={`All Notifications${notificationBadgeCount > 0 ? `, ${notificationBadgeCount} new` : ''}`}
      title="All Notifications"
      className={className}
    >
      <Bell size={20} strokeWidth={1.7} className="shrink-0" aria-hidden="true" />
      <span className="max-[860px]:hidden">All Notifications</span>
      {notificationBadgeCount > 0 && (
        <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white max-[860px]:absolute max-[860px]:top-1 max-[860px]:right-1">
          {notificationBadgeCount}
        </span>
      )}
    </button>
  );
}
