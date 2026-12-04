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
      <h2 className="sr-only px-2 pb-2 text-xs font-semibold text-text-muted md:not-sr-only">Public channels</h2>
      <nav aria-label="Workspace chat channels" className="flex min-h-0 gap-1.5 overflow-x-auto p-1 md:flex-col md:overflow-x-hidden md:overflow-y-auto">
        {channels.map((channel) => (
          <button
            key={channel.id}
            type="button"
            aria-pressed={channel.id === selectedId}
            onClick={() => onSelect(channel.id)}
            title={channel.name ?? undefined}
            className="group flex min-h-10 min-w-0 shrink-0 items-center gap-2 rounded-lg border border-transparent px-2.5 text-left text-sm font-medium text-text-muted transition-colors hover:bg-white/5 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary aria-pressed:border-primary/25 aria-pressed:bg-primary/15 aria-pressed:text-primary-text md:w-full"
          >
            <Hash size={15} className="shrink-0 text-text-muted group-aria-pressed:text-primary-text" aria-hidden="true" />
            <span className="truncate">{channel.name ?? 'Channel'}</span>
          </button>
        ))}
      </nav>
    </section>
  );
}
