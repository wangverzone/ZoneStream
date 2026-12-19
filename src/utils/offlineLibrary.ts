export interface OfflineEpisodeEntry {
  episodeId: string;
  seriesId: string;
  type: 'anime' | 'donghua' | 'movie';
  seriesTitle: string;
  episodeTitle: string;
  episodeNumber: string;
  poster: string;
  manifestUrl: string;
  cachedSegments: number;
  totalTargetSegments: number;
  qualityLabel?: string;
  serverName?: string;
  savedAt: string;
}

const OFFLINE_LIBRARY_KEY = 'zonestream_offline_episodes_v1';
export const OFFLINE_LIBRARY_UPDATED_EVENT = 'zonestream:offline-library-updated';

const STREAM_MANIFEST_CACHE = 'zonestream-stream-manifests-v2';
const STREAM_SEGMENT_CACHE = 'zonestream-stream-segments-v2';
const STREAM_META_CACHE = 'zonestream-stream-meta-v2';

function notifyUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OFFLINE_LIBRARY_UPDATED_EVENT));
  }
}

export function getOfflineEpisodes(): OfflineEpisodeEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(OFFLINE_LIBRARY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => x && typeof x.episodeId === 'string' && x.episodeId.trim())
      .sort(
        (a, b) =>
          new Date(b.savedAt || 0).getTime() - new Date(a.savedAt || 0).getTime()
      );
  } catch {
    return [];
  }
}

export function upsertOfflineEpisode(entry: OfflineEpisodeEntry): OfflineEpisodeEntry[] {
  const existing = getOfflineEpisodes().filter((x) => x.episodeId !== entry.episodeId);
  const next = [entry, ...existing].slice(0, 60);
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(OFFLINE_LIBRARY_KEY, JSON.stringify(next));
      notifyUpdated();
    } catch {
      // Ignore quota errors
    }
  }
  return next;
}

export async function removeOfflineEpisode(episodeId: string): Promise<OfflineEpisodeEntry[]> {
  const all = getOfflineEpisodes();
  const target = all.find((x) => x.episodeId === episodeId);
  const next = all.filter((x) => x.episodeId !== episodeId);

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(OFFLINE_LIBRARY_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }

    if ('caches' in window && target) {
      try {
        const [manifestCache, metaCache] = await Promise.all([
          window.caches.open(STREAM_MANIFEST_CACHE),
          window.caches.open(STREAM_META_CACHE),
        ]);
        if (target.manifestUrl) {
          await manifestCache.delete(target.manifestUrl);
        }
        const metaKeys = await metaCache.keys();
        const encodedId = encodeURIComponent(episodeId);
        await Promise.all(
          metaKeys
            .filter((req) => req.url.includes(episodeId) || req.url.includes(encodedId))
            .map((req) => metaCache.delete(req))
        );
      } catch {
        // Ignore cache cleanup error
      }
    }

    notifyUpdated();
  }

  return next;
}

export async function clearAllOfflineEpisodes(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(OFFLINE_LIBRARY_KEY);
    if ('caches' in window) {
      await Promise.allSettled([
        window.caches.delete(STREAM_MANIFEST_CACHE),
        window.caches.delete(STREAM_SEGMENT_CACHE),
      ]);
    }
    notifyUpdated();
  } catch {
    // Ignore
  }
}

export function isEpisodeSavedOffline(episodeId: string): boolean {
  return getOfflineEpisodes().some((x) => x.episodeId === episodeId);
}

export async function estimateCacheStorageMb(): Promise<number | null> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) return null;
  try {
    const est = await navigator.storage.estimate();
    if (typeof est.usage !== 'number') return null;
    return Math.round((est.usage / (1024 * 1024)) * 10) / 10;
  } catch {
    return null;
  }
}
