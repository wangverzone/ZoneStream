export type WatchlistStatus = 'watching' | 'planned' | 'completed' | 'favorite';

export const WATCHLIST_STATUS_OPTIONS: Array<{
  id: 'all' | WatchlistStatus;
  label: string;
}> = [
  { id: 'all', label: 'Semua' },
  { id: 'watching', label: 'Sedang Ditonton' },
  { id: 'completed', label: 'Selesai' },
  { id: 'planned', label: 'Rencana Tonton' },
  { id: 'favorite', label: 'Favorit' },
];

const STORAGE_KEY = 'zonestream_library_status_v1';
export const LIBRARY_STATUS_UPDATED_EVENT = 'zonestream:library-status-updated';

type StatusMap = Record<string, WatchlistStatus>;

function makeKey(type: string, id: string): string {
  return `${type}:${id}`;
}

export function getWatchlistStatusMap(): StatusMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as StatusMap) : {};
  } catch {
    return {};
  }
}

export function getWatchlistItemStatus(type: string, id: string): WatchlistStatus {
  const map = getWatchlistStatusMap();
  return map[makeKey(type, id)] || 'watching';
}

export function setWatchlistItemStatus(
  type: string,
  id: string,
  status: WatchlistStatus
): StatusMap {
  const map = getWatchlistStatusMap();
  const next: StatusMap = { ...map, [makeKey(type, id)]: status };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    window.dispatchEvent(new CustomEvent(LIBRARY_STATUS_UPDATED_EVENT, { detail: next }));
  }
  return next;
}

export function getWatchlistStatusLabel(status: WatchlistStatus): string {
  switch (status) {
    case 'planned':
      return 'Rencana Tonton';
    case 'completed':
      return 'Selesai';
    case 'favorite':
      return 'Favorit';
    default:
      return 'Sedang Ditonton';
  }
}
