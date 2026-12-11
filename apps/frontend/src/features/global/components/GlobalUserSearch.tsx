import { useEffect, useId, useState, type KeyboardEvent } from 'react';
import { PanelRightOpen } from 'lucide-react';
import SearchBar from '@/components/ui/SearchBar';
import UserAvatar from '@/components/ui/UserAvatar';
import { useAuth } from '@/hooks/useAuth';
import { USER_SEARCH_MIN_LENGTH, useUserSearch } from '../dm/hooks/useUserSearch';
import type { OperatorProfile } from '../dm/types/friends-dms.types';
import UserProfileDrawer from './UserProfileDrawer';

export default function GlobalUserSearch() {
  const { user } = useAuth();
  const inputId = useId();
  const listId = useId();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [profile, setProfile] = useState<OperatorProfile>();
  const hasSearchTerm = query.trim().length >= USER_SEARCH_MIN_LENGTH;
  const expanded = isOpen && hasSearchTerm;
  const { results, isSearching, error } = useUserSearch(expanded ? query : '', user?.id);
  const activeResult = expanded ? results[activeIndex] : undefined;
  const activeOptionId = activeResult ? `${listId}-${activeResult.id}` : undefined;

  useEffect(() => {
    if (activeOptionId) document.getElementById(activeOptionId)?.scrollIntoView({ block: 'nearest' });
  }, [activeOptionId]);

  function closeResults() {
    setIsOpen(false);
    setActiveIndex(-1);
  }

  function openResult(operator: OperatorProfile) {
    closeResults();
    setQuery('');
    setProfile(operator);
  }

  function closeProfile() {
    setProfile(undefined);
    requestAnimationFrame(() => document.getElementById(inputId)?.focus());
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;

    if (event.key === 'Escape' && expanded) {
      event.preventDefault();
      event.stopPropagation();
      closeResults();
      return;
    }

    if (hasSearchTerm && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      setIsOpen(true);
      if (results.length === 0) return;
      setActiveIndex((current) => {
        if (event.key === 'ArrowDown') return (current + 1) % results.length;
        return current <= 0 ? results.length - 1 : current - 1;
      });
      return;
    }

    if (event.key === 'Enter' && expanded && results.length > 0) {
      event.preventDefault();
      const term = query.trim();
      const exactMatch = results.find(({ username, email }) => (
        username === term || email?.toLowerCase() === term.toLowerCase()
      ));
      const result = activeResult ?? exactMatch ?? (results.length === 1 ? results[0] : undefined);
      if (result) openResult(result);
      else setActiveIndex(0);
    }
  }

  return (
    <div
      role="search"
      className="relative min-w-0 max-w-[420px] flex-1"
      onBlur={(event) => {
        if (event.currentTarget.contains(event.target) && !event.currentTarget.contains(event.relatedTarget)) {
          closeResults();
        }
      }}
    >
      <SearchBar
        value={query}
        onChange={(value) => {
          setQuery(value);
          setActiveIndex(-1);
          setIsOpen(true);
        }}
        placeholder="Search users by email or username"
        className="rounded-[11px] bg-card!"
        inputProps={{
          id: inputId,
          role: 'combobox',
          'aria-label': 'Search users by email or username',
          'aria-autocomplete': 'list',
          'aria-expanded': expanded,
          'aria-controls': expanded ? listId : undefined,
          'aria-activedescendant': activeOptionId,
          autoComplete: 'off',
          autoCapitalize: 'none',
          spellCheck: false,
          onFocus: () => setIsOpen(true),
          onClick: () => setIsOpen(true),
          onKeyDown: handleKeyDown,
        }}
      />

      {expanded && (
        <div className="absolute top-full left-0 z-30 mt-2 w-[min(420px,calc(100vw-7rem))] min-w-full overflow-hidden rounded-xl border border-border bg-dropdown shadow-xl shadow-black/40">
          <ul id={listId} role="listbox" aria-label="Matching users" className="max-h-72 overflow-y-auto overscroll-contain">
            {results.map((operator, index) => (
              <li key={operator.id} role="presentation">
                <button
                  id={`${listId}-${operator.id}`}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={index === activeIndex}
                  aria-haspopup="dialog"
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => openResult(operator)}
                  className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-sm hover:bg-primary/10 aria-selected:bg-primary/15"
                >
                  <UserAvatar operator={operator} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-text">{operator.username}</span>
                    {operator.email && <span className="block truncate text-xs text-text-muted">{operator.email}</span>}
                  </span>
                  <PanelRightOpen size={15} className="shrink-0 text-text-muted" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          {results.length === 0 && (
            <p role="status" className="px-3 py-3 text-sm text-text-muted">
              {isSearching ? 'Searching…' : error ? error.message : 'No matching users.'}
            </p>
          )}
        </div>
      )}

      {profile && <UserProfileDrawer profile={profile} onClose={closeProfile} />}
    </div>
  );
}
