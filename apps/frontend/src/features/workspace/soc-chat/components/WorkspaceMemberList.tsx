import { useState } from 'react';
import { ChevronRight, Loader2 } from 'lucide-react';
import Button from '@/components/ui/Button';
import SearchBar from '@/components/ui/SearchBar';
import UserAvatar from '@/components/ui/UserAvatar';
import WorkspaceRoleBadge from '@/features/workspace/components/WorkspaceRoleBadge';
import type { WorkspaceChatMember } from '../types/chat.types';

export default function WorkspaceMemberList({
  members,
  selectedId,
  onlineUsers,
  presenceAvailable,
  isLoading,
  isFetching,
  hasError,
  onRetry,
  onSelect,
}: {
  members: WorkspaceChatMember[];
  selectedId?: string;
  onlineUsers: Set<string>;
  presenceAvailable: boolean;
  isLoading: boolean;
  isFetching: boolean;
  hasError: boolean;
  onRetry: () => void;
  onSelect: (id: string) => void;
}) {
  const [search, setSearch] = useState('');
  const term = search.trim().toLowerCase();
  const visibleMembers = members.filter(({ username }) => username.toLowerCase().includes(term));

  return (
    <section aria-label="Workspace members" className="flex min-h-0 flex-1 flex-col px-3 pb-3">
      <div className="flex items-center justify-between px-1 pb-2.5">
        <h2 className="text-xs font-semibold text-text-muted">Members</h2>
        {members.length > 0 && (
          <span className="text-xs tabular-nums text-text-muted" aria-label={`${members.length} teammates`}>
            {members.length}
          </span>
        )}
      </div>

      {members.length > 0 && (
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Find a teammate"
          className="mb-2 shrink-0"
        />
      )}

      {isLoading && (
        <p role="status" className="flex items-center gap-2 px-1 py-2 text-sm text-text-muted">
          <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />
          Loading members…
        </p>
      )}
      {hasError && (
        <Button variant="secondary" disabled={isFetching} onClick={onRetry} className="mb-2 w-full text-xs">
          {isFetching ? 'Loading members…' : 'Retry loading members'}
        </Button>
      )}
      {!isLoading && !hasError && visibleMembers.length === 0 && (
        <p className="px-1 py-2 text-sm text-text-muted">
          {term ? 'No matching teammates.' : 'No other active members yet.'}
        </p>
      )}

      <ul className="min-h-0 space-y-1 overflow-y-auto overscroll-contain p-1">
        {visibleMembers.map((member) => {
          const online = presenceAvailable && onlineUsers.has(member.id);
          const status = online ? 'Online' : presenceAvailable ? 'Offline' : 'Presence unavailable';
          return (
            <li key={member.id}>
              <button
                type="button"
                aria-pressed={selectedId === member.id}
                onClick={() => onSelect(member.id)}
                className="group flex w-full min-w-0 items-center gap-2.5 rounded-lg border border-transparent px-2 py-1.5 text-left transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary aria-pressed:border-primary/25 aria-pressed:bg-primary/15"
              >
                <span className="relative shrink-0" aria-hidden="true">
                  <UserAvatar operator={member} />
                  <span className={`absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-sidebar ${online ? 'bg-success' : 'bg-text-muted/70'}`} title={status} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                  <span className="max-w-full truncate text-sm font-medium text-text group-aria-pressed:text-primary-text" title={member.username}>{member.username}</span>
                  <span className="sr-only">{status}</span>
                  <WorkspaceRoleBadge role={member.role} />
                </span>
                <ChevronRight size={14} className="shrink-0 text-text-muted opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 group-aria-pressed:opacity-100" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
