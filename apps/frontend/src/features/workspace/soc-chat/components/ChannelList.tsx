import { Hash, Plus, Trash2 } from 'lucide-react';
import type { WorkspaceChannel } from '../types/chat.types';

export default function ChannelList({
  channels,
  selectedId,
  onSelect,
  canManageChannels,
  defaultChannelId,
  onCreateChannel,
  onRemoveChannel,
}: {
  channels: WorkspaceChannel[];
  selectedId?: string;
  onSelect: (id: string) => void;
  canManageChannels: boolean;
  defaultChannelId?: string;
  onCreateChannel: () => void;
  onRemoveChannel: (channel: WorkspaceChannel) => void;
}) {
  return (
    <section className="flex min-h-0 min-w-0 flex-col md:max-h-[40%] md:px-3">
      <div className="mb-1 hidden items-center justify-between px-2 md:flex">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">Channels</h2>
        {canManageChannels && (
          <button
            type="button"
            onClick={onCreateChannel}
            title="Create channel"
            aria-label="Create channel"
            className="grid size-6 place-items-center rounded-md text-text-muted transition-colors hover:bg-white/[0.05] hover:text-primary-light focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
          >
            <Plus size={14} aria-hidden="true" />
          </button>
        )}
      </div>
      <nav aria-label="Workspace chat channels" className="flex min-h-0 gap-1 overflow-x-auto p-1 md:flex-col md:overflow-x-hidden md:overflow-y-auto">
        {channels.map((channel) => {
          const unreadCount = channel.unreadCount ?? 0;
          const hasUnread = unreadCount > 0;
          const isSelected = channel.id === selectedId;
          const removeLabel = `Remove #${channel.name ?? 'channel'}`;

          return (
            <div
              key={channel.id}
              className={`flex min-w-0 shrink-0 items-center rounded-lg transition-colors md:w-full ${isSelected ? 'bg-primary/[0.12]' : 'hover:bg-white/[0.04]'}`}
            >
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelect(channel.id)}
                title={channel.name ?? undefined}
                className={`group flex min-h-8 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] hover:text-text-secondary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary aria-pressed:text-text ${hasUnread ? 'font-semibold text-primary-pale' : 'font-medium text-text-muted'}`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Hash
                    size={16}
                    className={`shrink-0 ${hasUnread ? 'text-primary-light' : 'text-text-hint group-aria-pressed:text-primary-light'}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{channel.name ?? 'Channel'}</span>
                </span>
                {hasUnread && (
                  <span
                    aria-label={`${unreadCount} unread ${unreadCount === 1 ? 'message' : 'messages'}`}
                    className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/[0.08] px-1.5 font-mono text-[10px] leading-none font-semibold tabular-nums text-primary-light"
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
              {canManageChannels && channel.id !== defaultChannelId && (
                <button
                  type="button"
                  aria-label={removeLabel}
                  title={removeLabel}
                  onClick={() => onRemoveChannel(channel)}
                  className="mr-1.5 grid size-7 shrink-0 place-items-center rounded-md text-text-hint transition-colors hover:bg-danger/10 hover:text-danger-text focus-visible:outline-2 focus-visible:outline-danger"
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          );
        })}
      </nav>
    </section>
  );
}
