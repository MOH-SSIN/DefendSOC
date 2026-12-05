import { Hash } from 'lucide-react';
import type { WorkspaceChannel } from '../types/chat.types';

export default function ChannelList({
  channels,
  selectedId,
  onSelect,
}: {
  channels: WorkspaceChannel[];
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  return (
    <section className="flex min-h-0 min-w-0 flex-col md:max-h-[40%] md:px-3">
      <h2 className="hidden px-2 pb-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-text-faint md:block">Channels</h2>
      <nav aria-label="Workspace chat channels" className="flex min-h-0 gap-1.5 overflow-x-auto p-1 md:flex-col md:overflow-x-hidden md:overflow-y-auto">
        {channels.map((channel) => (
          <button
            key={channel.id}
            type="button"
            aria-pressed={channel.id === selectedId}
            onClick={() => onSelect(channel.id)}
            title={channel.name ?? undefined}
            className="group flex min-h-11 min-w-0 shrink-0 items-center gap-2.5 rounded-xl border border-transparent px-3 text-left text-sm font-medium text-text-muted transition-colors hover:bg-white/[0.045] hover:text-text focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary aria-pressed:border-border aria-pressed:bg-white/[0.075] aria-pressed:text-text md:w-full"
          >
            <Hash size={17} className="shrink-0 text-text-faint group-aria-pressed:text-text-muted" aria-hidden="true" />
            <span className="truncate">{channel.name ?? 'Channel'}</span>
          </button>
        ))}
      </nav>
    </section>
  );
}
