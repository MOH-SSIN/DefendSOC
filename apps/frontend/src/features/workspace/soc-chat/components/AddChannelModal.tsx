import { useState, type FormEvent } from 'react';
import { Hash, Loader2, X } from 'lucide-react';
import Button from '@/components/ui/Button';
import { showToast } from '@/components/ui/toast';
import { createWorkspaceChannel } from '../services/chat.service';
import type { WorkspaceChannel } from '../types/chat.types';

export default function AddChannelModal({
  workspaceId,
  onClose,
  onCreated,
}: {
  workspaceId: string;
  onClose: () => void;
  onCreated: (channel: WorkspaceChannel) => void;
}) {
  const [name, setName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const normalizedName = name.trim().toLowerCase().replace(/\s+/g, '-');
  const isValidName = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalizedName)
    && normalizedName.length >= 2
    && normalizedName.length <= 50;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValidName || isCreating) return;

    setIsCreating(true);
    try {
      const channel = await createWorkspaceChannel(workspaceId, normalizedName);
      onCreated(channel);
      showToast.success(`#${channel.name} channel created.`);
      onClose();
    } catch (error) {
      showToast.error(
        error instanceof Error ? error.message : 'Could not create the channel.',
        'workspace-channel-create',
      );
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isCreating) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-channel-title"
        className="w-full max-w-md rounded-2xl border border-white/[0.09] bg-[#0b1120] p-5 shadow-2xl shadow-black/50 sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="add-channel-title" className="text-lg font-semibold text-slate-100">
              Add a channel
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Create a public channel for active workspace members.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isCreating}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/[0.06] hover:text-slate-200 disabled:opacity-50"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <form className="mt-6" onSubmit={(event) => void handleSubmit(event)}>
          <label htmlFor="workspace-channel-name" className="mb-2 block text-xs font-medium text-slate-300">
            Channel name
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.09] bg-[#070c14] px-3 focus-within:border-cyan-500/50 focus-within:ring-2 focus-within:ring-cyan-500/10">
            <Hash size={16} className="shrink-0 text-slate-500" aria-hidden="true" />
            <input
              id="workspace-channel-name"
              autoFocus
              required
              minLength={2}
              maxLength={50}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="incident-response"
              disabled={isCreating}
              className="h-11 min-w-0 flex-1 bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-600 disabled:opacity-60"
            />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Use lowercase letters, numbers, and hyphens. Spaces become hyphens.
          </p>
          {name.trim() && !isValidName && (
            <p className="mt-2 text-xs text-rose-300">
              Enter 2–50 characters, using letters, numbers, and hyphens.
            </p>
          )}

          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose} disabled={isCreating}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={!isValidName || isCreating}>
              {isCreating
                ? <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                : <Hash size={15} aria-hidden="true" />}
              {isCreating ? 'Creating…' : 'Add channel'}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
