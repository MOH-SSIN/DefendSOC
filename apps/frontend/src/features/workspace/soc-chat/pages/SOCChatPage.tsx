import { useEffect, useId, useRef, useState } from 'react';
import { skipToken, useQuery } from '@tanstack/react-query';
import { ChevronDown, Hash, Loader2, Users } from 'lucide-react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import Button from '@/components/ui/Button';
import { showToast } from '@/components/ui/toast';
import { dmService } from '@/features/global/dm/services/friends-dms.service';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { useWorkspace } from '@/hooks/useWorkspace';
import { ApiError } from '@/lib/api';
import ChannelList from '../components/ChannelList';
import WorkspaceConversation from '../components/WorkspaceConversation';
import WorkspaceMemberList from '../components/WorkspaceMemberList';
import { getWorkspaceChannels, getWorkspaceChatMembers } from '../services/chat.service';

function SOCChatPage() {
  const { id: workspaceId, name } = useWorkspace();
  const { user } = useAuth();
  const { socket, isConnected, onlineUsers, checkOnlineUsers } = useSocket();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedChannelId, setSelectedChannelId] = useState<string>();
  const [membersOpen, setMembersOpen] = useState(false);
  const membersPanelId = useId();
  const membersToggle = useRef<HTMLButtonElement>(null);
  const channelsQuery = useQuery({
    queryKey: ['workspace-chat-channels', user?.id, workspaceId],
    queryFn: ({ signal }) => getWorkspaceChannels(workspaceId, signal),
    retry: false,
  });
  const membersQuery = useQuery({
    queryKey: ['workspace-chat-members', user?.id, workspaceId],
    queryFn: ({ signal }) => getWorkspaceChatMembers(workspaceId, signal),
    retry: false,
  });
  const memberId = searchParams.get('memberId');
  const memberUsername = searchParams.get('memberUsername');
  const wantsDm = Boolean(memberId || memberUsername);
  const member = membersQuery.data?.members.find((teammate) => (
    memberId ? teammate.id === memberId : teammate.username === memberUsername
  ));
  const dmQuery = useQuery({
    queryKey: ['workspace-chat-dm', user?.id, workspaceId, member?.id],
    queryFn: member ? async ({ signal }) => {
      const session = await dmService.openWorkspaceDmChannel(member.id, workspaceId, signal);
      if (!session.channelId) throw new Error('Could not open the direct message.');
      return session.channelId;
    } : skipToken,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const { data: roster, refetch: refetchMembers } = membersQuery;
  useEffect(() => {
    function onMembershipChange(event: Event) {
      const update = (event as CustomEvent<{
        workspaceId: string;
        targetUserId: string;
        action: string;
        member?: { status?: string };
      }>).detail;
      if (update?.workspaceId !== workspaceId) return;
      if (update.targetUserId === user?.id && (update.action === 'removed' || update.member?.status === 'DISABLED')) {
        showToast.error('You no longer have access to this workspace.', `workspace-access-${workspaceId}`);
        void navigate('/workspaces', { replace: true });
        return;
      }
      void refetchMembers();
    }

    window.addEventListener('defendsoc:workspace-members-updated', onMembershipChange);
    return () => window.removeEventListener('defendsoc:workspace-members-updated', onMembershipChange);
  }, [workspaceId, user?.id, navigate, refetchMembers]);

  useEffect(() => {
    const onConnect = () => { void refetchMembers(); };
    socket?.on('connect', onConnect);
    return () => { socket?.off('connect', onConnect); };
  }, [socket, refetchMembers]);

  useEffect(() => {
    if (isConnected && roster) checkOnlineUsers(roster.members.map(({ id }) => id));
  }, [checkOnlineUsers, isConnected, roster]);

  const { error: channelsError, errorUpdatedAt: channelsErrorAt } = channelsQuery;
  const { error: membersError, errorUpdatedAt: membersErrorAt } = membersQuery;
  const { error: dmError, errorUpdatedAt: dmErrorAt } = dmQuery;
  const accessDenied = [channelsError, membersError].some((error) => error instanceof ApiError && error.status === 403);
  useEffect(() => {
    if (accessDenied) {
      showToast.error('You no longer have access to this workspace.', `workspace-access-${workspaceId}`);
      return;
    }
    if (channelsError) showToast.error(channelsError.message, `workspace-channels-${workspaceId}`);
    if (membersError) showToast.error(membersError.message, `workspace-chat-members-${workspaceId}`);
    if (dmError) showToast.error(dmError.message, `workspace-chat-dm-${workspaceId}`);
  }, [accessDenied, channelsError, channelsErrorAt, membersError, membersErrorAt, dmError, dmErrorAt, workspaceId]);

  useEffect(() => {
    if (!wantsDm || !membersQuery.isSuccess || member) return;
    showToast.error('This teammate is no longer available in the workspace.', `workspace-chat-member-unavailable-${workspaceId}`);
    setSearchParams((current) => {
      const params = new URLSearchParams(current);
      params.delete('memberId');
      params.delete('memberUsername');
      return params;
    }, { replace: true });
  }, [wantsDm, membersQuery.isSuccess, member, setSearchParams, workspaceId]);

  if (accessDenied) return <Navigate to="/workspaces" replace />;

  function selectConversation(channelId?: string, teammateId?: string) {
    if (channelId) setSelectedChannelId(channelId);
    if (membersOpen && teammateId) membersToggle.current?.focus();
    setMembersOpen(false);
    if (teammateId ? teammateId === memberId : !wantsDm) return;
    setSearchParams((current) => {
      const params = new URLSearchParams(current);
      params.delete('memberUsername');
      if (teammateId) params.set('memberId', teammateId);
      else params.delete('memberId');
      return params;
    });
  }

  const channels = channelsQuery.data?.channels ?? [];
  const publicChannel = channels.find(({ id }) => id === selectedChannelId)
    ?? channels.find(({ name }) => name === 'general-ops')
    ?? channels[0];
  const channel = wantsDm ? dmQuery.data && { id: dmQuery.data, name: null } : publicChannel;
  const conversationQuery = wantsDm ? (member ? dmQuery : membersQuery) : channelsQuery;
  const loadingLabel = wantsDm ? 'Opening direct message…' : 'Loading workspace channels…';

  return (
    <div className="grid min-h-0 min-w-0 flex-1 grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-2xl border border-border bg-card shadow-xl shadow-page/40 md:grid-cols-[13rem_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)]">
      <h1 className="sr-only">{name} SOC Chat</h1>
      <aside aria-label="Chat navigation" className="flex min-h-0 min-w-0 flex-col border-b border-border bg-sidebar md:border-r md:border-b-0 md:pt-4">
        <div className="flex min-h-0 items-center gap-2 px-2.5 py-2 md:contents">
          <ChannelList
            channels={channels}
            selectedId={wantsDm ? undefined : publicChannel?.id}
            onSelect={(id) => selectConversation(id)}
          />
          <button
            ref={membersToggle}
            type="button"
            aria-expanded={membersOpen}
            aria-controls={membersPanelId}
            onClick={() => setMembersOpen((open) => !open)}
            className="ml-auto flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-text transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary aria-expanded:border-primary/35 aria-expanded:bg-primary/10 md:hidden"
          >
            <Users size={15} aria-hidden="true" />
            Members
            <ChevronDown size={13} className={membersOpen ? 'rotate-180' : undefined} aria-hidden="true" />
          </button>
        </div>
        <div id={membersPanelId} className={`${membersOpen ? 'flex' : 'hidden'} max-h-[min(32dvh,19rem)] min-h-0 flex-1 flex-col border-t border-border pt-3 md:mt-4 md:flex md:max-h-none md:pt-4`}>
          <WorkspaceMemberList
            members={roster?.members ?? []}
            selectedId={member?.id}
            onlineUsers={onlineUsers}
            presenceAvailable={isConnected}
            isLoading={membersQuery.isPending}
            isFetching={membersQuery.isFetching}
            hasError={membersQuery.isError}
            onRetry={() => { void refetchMembers(); }}
            onSelect={(id) => selectConversation(undefined, id)}
          />
        </div>
      </aside>

      {channel ? (
        <WorkspaceConversation key={channel.id} channel={channel} userId={user?.id} member={member} />
      ) : (
        <div className="grid min-h-0 place-content-center justify-items-center gap-3 bg-page p-4 text-center">
          {conversationQuery.isPending && (
            <p role="status" className="flex items-center gap-2 text-sm text-text-muted">
              <Loader2 size={16} className="text-primary motion-safe:animate-spin" aria-hidden="true" />
              {loadingLabel}
            </p>
          )}
          {conversationQuery.isError && (
            <Button variant="secondary" disabled={conversationQuery.isFetching} onClick={() => { void conversationQuery.refetch(); }}>
              {conversationQuery.isFetching ? 'Retrying…' : wantsDm ? 'Retry opening conversation' : 'Retry loading channels'}
            </Button>
          )}
          {!wantsDm && !conversationQuery.isPending && !conversationQuery.isError && (
            <>
              <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary-text">
                <Hash size={19} aria-hidden="true" />
              </span>
              <p className="text-sm text-text-muted">No public channels are available.</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default SOCChatPage;
