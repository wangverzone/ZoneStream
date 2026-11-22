export interface StreamCacheStatus {
  manifestCached: boolean;
  totalCachedManifests: number;
  totalCachedSegments: number;
}

export interface StreamPrecacheProgress {
  manifestUrl: string;
  cachedSegments: number;
  totalTargetSegments: number;
  manifestCached: boolean;
  done: boolean;
}

function resolveSwAssetUrl(url: string): string {
  try {
    return new URL(url, window.location.origin).href;
  } catch {
    return url;
  }
}

async function getActiveServiceWorker(): Promise<ServiceWorker | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  if (navigator.serviceWorker.controller) {
    return navigator.serviceWorker.controller;
  }
  try {
    const reg = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
    ]);
    return reg?.active || null;
  } catch {
    return null;
  }
}

export async function precacheStreamForOffline(options: {
  manifestUrl: string;
  episodeApiUrl?: string;
  subtitleUrls?: string[];
  maxSegments?: number;
}): Promise<boolean> {
  if (!options.manifestUrl) return false;
  const sw = await getActiveServiceWorker();
  if (!sw) return false;
  sw.postMessage({
    type: 'PRECACHE_HLS_STREAM',
    manifestUrl: resolveSwAssetUrl(options.manifestUrl),
    episodeApiUrl: options.episodeApiUrl ? resolveSwAssetUrl(options.episodeApiUrl) : undefined,
    subtitleUrls: (options.subtitleUrls || []).map(resolveSwAssetUrl),
    maxSegments: options.maxSegments ?? 4,
  });
  return true;
}

export async function getStreamCacheStatus(manifestUrl?: string): Promise<StreamCacheStatus> {
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const [manifestCache, segmentCache] = await Promise.all([
        window.caches.open('zonestream-stream-manifests-v2'),
        window.caches.open('zonestream-stream-segments-v2'),
      ]);
      const [manifestKeys, segKeys] = await Promise.all([
        manifestCache.keys(),
        segmentCache.keys(),
      ]);
      let manifestCached = false;
      if (manifestUrl) {
        const matched = await manifestCache.match(resolveSwAssetUrl(manifestUrl));
        manifestCached = Boolean(matched);
      }
      return {
        manifestCached,
        totalCachedManifests: manifestKeys.length,
        totalCachedSegments: segKeys.length,
      };
    } catch {
      // Fallback to postMessage below
    }
  }

  const sw = await getActiveServiceWorker();
  if (!sw) {
    return { manifestCached: false, totalCachedManifests: 0, totalCachedSegments: 0 };
  }

  return await new Promise<StreamCacheStatus>((resolve) => {
    const requestId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const timer = window.setTimeout(() => {
      navigator.serviceWorker.removeEventListener('message', onMsg);
      resolve({ manifestCached: false, totalCachedManifests: 0, totalCachedSegments: 0 });
    }, 1000);

    const onMsg = (evt: MessageEvent) => {
      const d = evt.data;
      if (d && d.type === 'STREAM_CACHE_STATUS' && d.requestId === requestId) {
        window.clearTimeout(timer);
        navigator.serviceWorker.removeEventListener('message', onMsg);
        resolve({
          manifestCached: Boolean(d.manifestCached),
          totalCachedManifests: Number(d.totalCachedManifests) || 0,
          totalCachedSegments: Number(d.totalCachedSegments) || 0,
        });
      }
    };

    navigator.serviceWorker.addEventListener('message', onMsg);
    sw.postMessage({
      type: 'GET_STREAM_CACHE_STATUS',
      requestId,
      manifestUrl: manifestUrl ? resolveSwAssetUrl(manifestUrl) : '',
    });
  });
}

export function subscribeStreamPrecacheProgress(
  handler: (progress: StreamPrecacheProgress) => void
): () => void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return () => {};
  }
  const onMsg = (evt: MessageEvent) => {
    const d = evt.data;
    if (d && d.type === 'HLS_PRECACHE_PROGRESS') {
      handler({
        manifestUrl: String(d.manifestUrl || ''),
        cachedSegments: Number(d.cachedSegments) || 0,
        totalTargetSegments: Number(d.totalTargetSegments) || 0,
        manifestCached: Boolean(d.manifestCached),
        done: Boolean(d.done),
      });
    }
  };
  navigator.serviceWorker.addEventListener('message', onMsg);
  return () => navigator.serviceWorker.removeEventListener('message', onMsg);
}
