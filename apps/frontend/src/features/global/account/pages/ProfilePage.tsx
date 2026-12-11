import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
import Button from '@/components/ui/Button';
import WorkspaceRoleBadge from '@/features/workspace/components/WorkspaceRoleBadge';
import { useAuth } from '@/hooks/useAuth';
import { getWorkspaces } from '../../workspaces/services/workspace.service';
import Avatar from '@/components/ui/Avatar';

export default function ProfilePage() {
  const { user } = useAuth();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['my-workspaces', user?.id],
    queryFn: getWorkspaces,
    enabled: Boolean(user),
  });

  useEffect(() => {
    const refresh = () => { void refetch(); };
    window.addEventListener('defendsoc:workspaces-updated', refresh);
    return () => window.removeEventListener('defendsoc:workspaces-updated', refresh);
  }, [refetch]);

  if (!user) return null;
  const memberships = data?.workspaces.filter(({ members }) => members[0]?.status === 'ACTIVE') ?? [];

  return (
    <article className="mx-auto w-full max-w-3xl">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">My profile</h1>
        <Link to="/account" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-primary">
          <Pencil size={15} aria-hidden="true" /> Edit profile
        </Link>
      </header>
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex items-center gap-4 border-b border-border bg-card-alt px-5 py-6 sm:px-7">
          <Avatar size="lg" className="w-16 h-16" />
          <div className="min-w-0">
            <h2 className="text-xl font-semibold [overflow-wrap:anywhere]">{user.username}</h2>
            <p className="mt-1 text-sm text-text-muted [overflow-wrap:anywhere]">{user.email}</p>
          </div>
        </div>
        <section className="px-5 py-5 sm:px-7">
          <h2 className="font-semibold">About</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-text-muted [overflow-wrap:anywhere]">{user.bio?.trim() || 'No bio yet.'}</p>
        </section>
        <section className="mx-5 border-t border-border py-5 sm:mx-7">
          <h2 className="mb-2 font-semibold">Workspace roles</h2>
          {isPending ? <p role="status" className="text-sm text-text-muted">Loading workspaces…</p>
            : isError ? <Button variant="secondary" onClick={() => void refetch()}>Retry loading workspaces</Button>
              : memberships.length === 0 ? <p className="text-sm text-text-muted">No active workspace memberships.</p>
                : (
                  <ul className="divide-y divide-border">
                    {memberships.map(({ id, name, slug, members }) => (
                      <li key={id} className="flex items-center justify-between gap-3 py-2">
                        <Link to={`/workspaces/${encodeURIComponent(slug)}/dashboard`} className="min-w-0 truncate text-sm text-text-secondary hover:underline">{name}</Link>
                        <WorkspaceRoleBadge role={members[0].role} />
                      </li>
                    ))}
                  </ul>
                )}
        </section>
      </div>
    </article>
  );
}
