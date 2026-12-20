const WATCHED_KEY = 'zonestream_watched_episodes_v1';
const MAX_WATCHED_ENTRIES = 600;
export const WATCHED_EPISODES_EVENT = 'zonestream:watched-episodes-updated';

function readList(): string[] {
  try {
    const raw = localStorage.getItem(WATCHED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function getWatchedEpisodeSet(): Set<string> {
  return new Set(readList());
}

export function isEpisodeWatched(episodeId: string): boolean {
  if (!episodeId) return false;
  return readList().includes(episodeId);
}

export function markEpisodeWatched(episodeId: string): void {
  if (!episodeId) return;
  try {
    const current = readList().filter((id) => id !== episodeId);
    current.unshift(episodeId);
    const trimmed = current.slice(0, MAX_WATCHED_ENTRIES);
    localStorage.setItem(WATCHED_KEY, JSON.stringify(trimmed));
    window.dispatchEvent(new CustomEvent(WATCHED_EPISODES_EVENT, { detail: { episodeId } }));
  } catch {
    // ignore storage quota failure
  }
}

export function clearWatchedEpisodes(): void {
  try {
    localStorage.removeItem(WATCHED_KEY);
    window.dispatchEvent(new CustomEvent(WATCHED_EPISODES_EVENT));
  } catch {
    // ignore
  }
}
