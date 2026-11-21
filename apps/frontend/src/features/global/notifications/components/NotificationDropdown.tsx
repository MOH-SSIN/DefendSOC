import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BellOff, CheckCheck, Radio } from 'lucide-react';
import type { AppNotification } from '../types/notification.types';
import { NotificationItem } from './NotificationItem';

interface NotificationDropdownProps {
  notifications: AppNotification[];
  isConnected: boolean;
  onMarkAsRead: (id: string) => Promise<void>;
  onClose: () => void;
}

export function NotificationDropdown({
  notifications,
  isConnected,
  onMarkAsRead,
  onClose,
}: NotificationDropdownProps) {
  const [isClearingAll, setIsClearingAll] = useState(false);

  const handleMarkAllRead = async () => {
    if (notifications.length === 0 || isClearingAll) return;
    setIsClearingAll(true);
    try {
      await Promise.allSettled(
        notifications.map((item) => onMarkAsRead(item.id))
      );
    } finally {
      setIsClearingAll(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Notifications"
      className="absolute right-0 z-50 mt-2.5 w-[380px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-cyan-500/25 bg-[#0B1120] shadow-[0_20px_50px_rgba(2,6,23,0.9)] ring-1 ring-slate-800"
    >
      {/* Top Cyber Header */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-[#080C14] px-4 py-3">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-semibold tracking-wider text-slate-100 uppercase">
            Alert &amp; Comms Feed
          </h3>
          <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-cyan-400">
            {notifications.length}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Live Socket Indicator */}
          <span
            title={
              isConnected
                ? 'Real-time WebSocket stream active'
                : 'Reconnecting real-time stream...'
            }
            className={`inline-flex items-center gap-1 font-mono text-[10px] ${
              isConnected ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            <Radio className="h-3 w-3" />
            {isConnected ? 'LIVE' : 'SYNC'}
          </span>

          {notifications.length > 0 && (
            <button
              type="button"
              disabled={isClearingAll}
              onClick={() => void handleMarkAllRead()}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 transition hover:text-cyan-400 disabled:opacity-50"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Notification Stream */}
      <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-800/60">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-800 bg-[#080C14] text-slate-500">
              <BellOff className="h-5 w-5" />
            </div>
            <p className="mt-3 text-xs font-medium text-slate-300">
              All clear — zero unread alerts
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Incoming friend requests, workspace invites, and SIEM threats appear here live.
            </p>
          </div>
        ) : (
          notifications.map((notification) => (
            <NotificationItem
              key={notification.id}
              notification={notification}
              onMarkAsRead={onMarkAsRead}
              onClose={onClose}
            />
          ))
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-slate-800 bg-[#080C14] px-4 py-2.5 text-center">
        <Link
          to="/notifications"
          onClick={onClose}
          className="text-xs font-medium text-cyan-400 transition hover:text-cyan-300"
        >
          Open Full Notification Center &rarr;
        </Link>
      </div>
    </div>
  );
}