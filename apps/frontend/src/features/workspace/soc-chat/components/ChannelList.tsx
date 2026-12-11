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
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Channels</h2>
        {canManageChannels && (
          <button
            type="button"
            onClick={onCreateChannel}
            title="Create channel"
            aria-label="Create channel"
            className="grid size-6 place-items-center rounded-md text-slate-400 transition-colors hover:bg-white/[0.05] hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cyan-400"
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
              className={`flex min-w-0 shrink-0 items-center rounded-lg transition-colors md:w-full ${isSelected ? 'bg-cyan-500/[0.12]' : 'hover:bg-white/[0.04]'}`}
            >
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelect(channel.id)}
                title={channel.name ?? undefined}
                className={`group flex min-h-8 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] hover:text-slate-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-400 aria-pressed:text-slate-100 ${hasUnread ? 'font-semibold text-cyan-100' : 'font-medium text-slate-400'}`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Hash
                    size={16}
                    className={`shrink-0 ${hasUnread ? 'text-cyan-300' : 'text-slate-500 group-aria-pressed:text-cyan-400'}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{channel.name ?? 'Channel'}</span>
                </span>
                {hasUnread && (
                  <span
                    aria-label={`${unreadCount} unread ${unreadCount === 1 ? 'message' : 'messages'}`}
                    className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full border border-cyan-400/20 bg-cyan-400/[0.08] px-1.5 font-mono text-[10px] leading-none font-semibold tabular-nums text-cyan-300"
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
                  className="mr-1.5 grid size-7 shrink-0 place-items-center rounded-md text-slate-500 transition-colors hover:bg-rose-500/10 hover:text-rose-300 focus-visible:outline-2 focus-visible:outline-rose-400"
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
