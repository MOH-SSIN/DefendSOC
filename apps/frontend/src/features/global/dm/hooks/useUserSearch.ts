import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { dmService } from '../services/friends-dms.service';

export const USER_SEARCH_MIN_LENGTH = 2;

export function useUserSearch(value: string, currentUserId?: string) {
  const query = value.trim();
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const canSearch = Boolean(currentUserId) && query.length >= USER_SEARCH_MIN_LENGTH;

  useEffect(() => {
    if (!canSearch) return;
    const timer = window.setTimeout(() => setDebouncedQuery(query), 300);
    return () => window.clearTimeout(timer);
  }, [canSearch, query]);

  const isCurrentQuery = canSearch && debouncedQuery === query;
  const search = useQuery({
    queryKey: ['user-search', currentUserId, debouncedQuery],
    queryFn: async ({ signal }) => {
      const users = await dmService.searchUser(debouncedQuery, signal);
      return users.filter(({ id }) => id !== currentUserId);
    },
    enabled: isCurrentQuery,
    retry: false,
    staleTime: 30_000,
  });

  return {
    results: isCurrentQuery ? search.data ?? [] : [],
    isSearching: canSearch && (!isCurrentQuery || search.isPending),
    error: isCurrentQuery ? search.error : null,
  };
}
