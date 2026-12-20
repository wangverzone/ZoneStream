import { useEffect, useMemo, useState } from 'react';
import { BsHash, BsPersonFill } from 'react-icons/bs';
import {
  SEARCH_MODAL_EVENT,
  normalizedCompare,
  tStatus,
  type RdChannel,
  type RdServer,
  type RdUser,
} from './types';
import {
  RdAvatar,
  RdDialog,
  RdDialogContent,
  RdDialogDescription,
  RdDialogHeader,
  RdDialogTitle,
  RdInput,
  RdList,
  RdListItem,
} from './ui';

interface SearchModalProps {
  friends: RdUser[];
  channels: RdChannel[];
  servers: RdServer[];
  onSelectDM: (user: RdUser) => void;
  onSelectServer: (server: RdServer) => void;
}

export function SearchModal({
  friends,
  channels,
  servers,
  onSelectDM,
  onSelectServer,
}: SearchModalProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ action: 'open' | 'close' }>).detail;
      setOpen(detail?.action === 'open');
      if (detail?.action === 'open') setQuery('');
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
        setQuery('');
      }
    };

    window.addEventListener(SEARCH_MODAL_EVENT, handleEvent);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener(SEARCH_MODAL_EVENT, handleEvent);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const results = useMemo(() => {
    const raw = query.trim();
    const prefix = raw[0];
    const clean =
      prefix === '@' || prefix === '#' || prefix === '!' || prefix === '*'
        ? raw.slice(1).trim()
        : raw;

    const showServers = prefix !== '@';
    const showUsers = prefix !== '#';

    const matchedServers = showServers
      ? servers.filter((s) => !clean || normalizedCompare(s.name, clean)).slice(0, 6)
      : [];

    const uniqueUsers = new Map<string, RdUser>();
    for (const c of channels) {
      if (!c.isGroup && !c.isGlobal) {
        uniqueUsers.set(c.id, {
          id: c.id,
          name: c.name,
          username: c.username,
          avatar: c.avatar,
          status: c.status,
        });
      }
    }
    for (const f of friends) {
      uniqueUsers.set(f.id, f);
    }

    const matchedUsers = showUsers
      ? Array.from(uniqueUsers.values())
          .filter(
            (u) =>
              !clean ||
              normalizedCompare(u.name, clean) ||
              normalizedCompare(u.username || '', clean) ||
              normalizedCompare(u.id, clean)
          )
          .slice(0, 8)
      : [];

    return { matchedServers, matchedUsers };
  }, [query, servers, channels, friends]);

  const hasResults = results.matchedServers.length > 0 || results.matchedUsers.length > 0;

  return (
    <RdDialog open={open} onOpenChange={setOpen}>
      <RdDialogContent className="max-w-lg gap-3 p-4">
        <RdDialogHeader>
          <RdDialogTitle className="sr-only">Quick Switcher</RdDialogTitle>
          <RdInput
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Where you want me to take you?"
            aria-label="Search for a channel or conversation"
            size="lg"
            className="shadow-inner"
          />
        </RdDialogHeader>

        <div className="max-h-[280px] overflow-y-auto space-y-2">
          <div className="px-1 text-xs font-semibold text-[#8e95a2]">
            {query.trim() ? 'SEARCH RESULTS' : 'LAST CHANNELS'}
          </div>
          {!hasResults ? (
            <RdDialogDescription className="px-1 py-4 text-[#6b7280]">
              No recent channels. Start a new search.
            </RdDialogDescription>
          ) : (
            <RdList className="space-y-0.5">
              {results.matchedServers.map((s) => (
                <RdListItem
                  key={s.id}
                  onClick={() => {
                    onSelectServer(s);
                    setOpen(false);
                  }}
                  className="gap-2.5 py-2 text-sm text-[#d8dbdf]"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#313338] text-[#b6bac3]">
                    <BsHash fontSize={18} />
                  </div>
                  <span className="truncate font-semibold">{s.name}</span>
                  <span className="ml-auto text-[11px] uppercase text-[#6b7280]">
                    {s.kind === 'global' ? 'Global' : 'Group'}
                  </span>
                </RdListItem>
              ))}
              {results.matchedUsers.map((u) => (
                <RdListItem
                  key={u.id}
                  onClick={() => {
                    onSelectDM(u);
                    setOpen(false);
                  }}
                  className="gap-2.5 py-2 text-sm text-[#d8dbdf]"
                >
                  <RdAvatar size="sm" src={u.avatar} alt={u.name} status={u.status} />
                  <div className="min-w-0 flex-1 truncate">
                    <span className="font-semibold">{u.name}</span>
                    {u.username && (
                      <span className="ml-1.5 text-xs text-[#6b7280]">@{u.username}</span>
                    )}
                  </div>
                  <span className="text-[11px] text-[#8e95a2] inline-flex items-center gap-1">
                    <BsPersonFill /> {tStatus(u.status)}
                  </span>
                </RdListItem>
              ))}
            </RdList>
          )}
        </div>

        <div className="border-t border-white/10 pt-2.5 text-xs text-[#8e95a2]">
          <strong className="text-green-400">HERE&apos;S A TIP:</strong> Write{' '}
          <span className="font-mono text-[#d8dbdf]">@</span>,{' '}
          <span className="font-mono text-[#d8dbdf]">#</span>,{' '}
          <span className="font-mono text-[#d8dbdf]">!</span> or{' '}
          <span className="font-mono text-[#d8dbdf]">*</span> in the beginning of your search to
          limit results.
        </div>
      </RdDialogContent>
    </RdDialog>
  );
}
