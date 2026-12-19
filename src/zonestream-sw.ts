/* eslint-disable no-restricted-globals */

interface PrecacheEntry {
  url: string;
  revision?: string | null;
}

interface SwExtendableEvent extends Event {
  waitUntil(promise: Promise<unknown>): void;
}

interface SwFetchEvent extends SwExtendableEvent {
  request: Request;
  respondWith(response: Promise<Response> | Response): void;
}

interface SwMessageEvent extends SwExtendableEvent {
  data: any;
  source?: {
    id?: string;
    postMessage(message: unknown): void;
  } | null;
}

interface SwClient {
  id: string;
  postMessage(message: unknown): void;
}

interface SwGlobalScope {
  __WB_MANIFEST?: Array<PrecacheEntry | string>;
  location: Location;
  navigator: Navigator;
  caches: CacheStorage;
  clients: {
    claim(): Promise<void>;
    matchAll(options?: { type?: string; includeUncontrolled?: boolean }): Promise<SwClient[]>;
  };
  skipWaiting(): Promise<void>;
  addEventListener(type: 'install' | 'activate', listener: (event: SwExtendableEvent) => void): void;
  addEventListener(type: 'fetch', listener: (event: SwFetchEvent) => void): void;
  addEventListener(type: 'message', listener: (event: SwMessageEvent) => void): void;
  addEventListener(type: string, listener: EventListenerOrEventListenerObject): void;
}

const sw = self as unknown as SwGlobalScope;

const CACHE_PREFIX = 'zonestream-';
const PRECACHE_NAME = 'zonestream-precache-v2';
const SHELL_CACHE = 'zonestream-shell-v2';
const ASSETS_CACHE = 'zonestream-assets-v2';
const POSTERS_CACHE = 'zonestream-hd-posters-v2';
const STREAM_META_CACHE = 'zonestream-stream-meta-v2';
const STREAM_MANIFEST_CACHE = 'zonestream-stream-manifests-v2';
const STREAM_SEGMENT_CACHE = 'zonestream-stream-segments-v2';
const FEED_CACHE = 'zonestream-feed-cache-v2';

const ACTIVE_CACHES = new Set([
  PRECACHE_NAME,
  SHELL_CACHE,
  ASSETS_CACHE,
  POSTERS_CACHE,
  STREAM_META_CACHE,
  STREAM_MANIFEST_CACHE,
  STREAM_SEGMENT_CACHE,
  FEED_CACHE,
]);

const MAX_MANIFEST_ENTRIES = 160;
const MAX_SEGMENT_ENTRIES = 95;
const MAX_META_ENTRIES = 90;
const MAX_POSTER_ENTRIES = 260;
const MAX_FEED_ENTRIES = 40;
const MAX_ASSET_ENTRIES = 120;
const MAX_SEGMENT_BYTES = 12 * 1024 * 1024; // 12 MB cap per cached segment to protect browser storage quota
const MANIFEST_FRESH_MS = 180_000; // Serve immediately without blocking for 3 minutes, revalidate in background
const MANIFEST_STALE_RACE_MS = 2_400; // Wait max 2.4s on flaky network before falling back to cached manifest

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const RAW_WB_MANIFEST = (self as any).__WB_MANIFEST;
const PRECACHE_LIST: Array<PrecacheEntry | string> = Array.isArray(RAW_WB_MANIFEST)
  ? RAW_WB_MANIFEST
  : [];

const inFlightManifestRevalidations = new Map<string, Promise<Response | null>>();

function getUrlString(entry: PrecacheEntry | string): string {
  return typeof entry === 'string' ? entry : entry.url;
}

function isSameOrigin(url: URL): boolean {
  return url.origin === sw.location.origin;
}

function getProxyInnerUrl(url: URL): string {
  if (!url.pathname.startsWith('/api/stream/hls-proxy')) return '';
  return String(url.searchParams.get('url') || '').trim();
}

function isDirectManifestUrl(url: URL): boolean {
  const path = url.pathname.toLowerCase();
  return /\.(m3u8|mpd)$/i.test(path) || path.includes('playlist.m3u8');
}

function isHlsProxyRequest(url: URL): boolean {
  return url.pathname.startsWith('/api/stream/hls-proxy');
}

function isStreamMetaRequest(url: URL): boolean {
  if (!isSameOrigin(url)) return false;
  return (
    url.pathname.startsWith('/api/stream/episode/') ||
    url.pathname.startsWith('/api/stream/detail/') ||
    url.pathname.startsWith('/api/stream/mirror-source/') ||
    url.pathname.startsWith('/api/stream/server/')
  );
}

function isSubtitleRequest(url: URL): boolean {
  return (
    (isSameOrigin(url) && url.pathname.startsWith('/api/stream/sub-vtt')) ||
    /\.(vtt|srt)(\?|$)/i.test(url.pathname)
  );
}

function isPosterRequest(url: URL): boolean {
  return (
    (isSameOrigin(url) && url.pathname.startsWith('/api/stream/img')) ||
    url.hostname.endsWith('anilist.co') ||
    url.hostname.endsWith('myanimelist.net') ||
    url.hostname.endsWith('metahub.space')
  );
}

function isFeedRequest(url: URL): boolean {
  if (!isSameOrigin(url)) return false;
  return /^\/api\/stream\/(home|schedule|catalog)/i.test(url.pathname);
}

function isFontOrStaticAsset(url: URL): boolean {
  if (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  ) {
    return true;
  }
  if (!isSameOrigin(url)) return false;
  if (url.pathname.startsWith('/api/')) return false;
  return /\.(js|mjs|css|png|jpg|jpeg|webp|svg|ico|woff|woff2|jfif)$/i.test(url.pathname);
}

function isManifestContentType(contentType: string): boolean {
  const ct = contentType.toLowerCase();
  return (
    ct.includes('mpegurl') ||
    ct.includes('m3u') ||
    ct.includes('dash+xml')
  );
}

async function trimCache(cacheName: string, maxEntries: number): Promise<void> {
  try {
    const cache = await sw.caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length <= maxEntries) return;
    const removeCount = keys.length - maxEntries;
    for (let i = 0; i < removeCount; i++) {
      await cache.delete(keys[i]);
    }
  } catch {
    // Ignore storage trim errors
  }
}

async function safeCachePut(cacheName: string, request: Request | string, response: Response, maxEntries: number): Promise<void> {
  try {
    if (!response || (response.status !== 200 && response.type !== 'opaque')) return;
    const cache = await sw.caches.open(cacheName);
    await cache.put(request, response.clone());
    void trimCache(cacheName, maxEntries);
  } catch {
    // Handle QuotaExceededError gracefully by evicting oldest segment entries
    if (cacheName === STREAM_SEGMENT_CACHE) {
      try {
        const segCache = await sw.caches.open(STREAM_SEGMENT_CACHE);
        const keys = await segCache.keys();
        for (let i = 0; i < Math.min(10, keys.length); i++) {
          await segCache.delete(keys[i]);
        }
        await segCache.put(request, response.clone());
      } catch {
        // Ignore if storage quota is completely full
      }
    }
  }
}

async function stampManifestResponse(response: Response): Promise<Response> {
  const headers = new Headers(response.headers);
  headers.set('X-ZoneStream-SW-Cached-At', String(Date.now()));
  const body = await response.clone().arrayBuffer();
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function getCachedTimestamp(response: Response): number {
  const raw = response.headers.get('X-ZoneStream-SW-Cached-At');
  const parsed = raw ? Number(raw) : 0;
  return Number.isFinite(parsed) ? parsed : 0;
}

async function fetchWithTimeout(request: Request | string, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function normalizeProxyAssetUrl(rawOrRelativeUri: string, baseManifestUrl: string): string {
  try {
    const trimmed = rawOrRelativeUri.trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('/api/stream/hls-proxy')) {
      return new URL(trimmed, sw.location.origin).href;
    }
    const resolved = new URL(trimmed, baseManifestUrl).href;
    return resolved;
  } catch {
    return '';
  }
}

function parseManifestAssets(manifestText: string, manifestUrl: string): {
  isMaster: boolean;
  childManifests: string[];
  keyUrls: string[];
  mapUrls: string[];
  segmentUrls: string[];
} {
  const lines = manifestText.split(/\r?\n/);
  const isMaster = lines.some((l) => l.trim().startsWith('#EXT-X-STREAM-INF'));
  const childManifests: string[] = [];
  const keyUrls: string[] = [];
  const mapUrls: string[] = [];
  const segmentUrls: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('#EXT-X-KEY:')) {
      const m = line.match(/URI="([^"]+)"/i);
      if (m?.[1]) {
        const u = normalizeProxyAssetUrl(m[1], manifestUrl);
        if (u && !keyUrls.includes(u)) keyUrls.push(u);
      }
      continue;
    }
    if (line.startsWith('#EXT-X-MAP:')) {
      const m = line.match(/URI="([^"]+)"/i);
      if (m?.[1]) {
        const u = normalizeProxyAssetUrl(m[1], manifestUrl);
        if (u && !mapUrls.includes(u)) mapUrls.push(u);
      }
      continue;
    }
    if (!line.startsWith('#')) {
      const u = normalizeProxyAssetUrl(line, manifestUrl);
      if (!u) continue;
      if (isMaster) {
        if (!childManifests.includes(u)) childManifests.push(u);
      } else {
        segmentUrls.push(u);
      }
    }
  }

  return { isMaster, childManifests, keyUrls, mapUrls, segmentUrls };
}

async function cacheSegmentIfSmallAndValid(url: string, timeoutMs = 22_000): Promise<boolean> {
  try {
    const segCache = await sw.caches.open(STREAM_SEGMENT_CACHE);
    const existing = await segCache.match(url);
    if (existing) return true;

    const resp = await fetchWithTimeout(url, timeoutMs);
    if (!resp.ok || resp.status === 206) return false;
    const lenHeader = Number(resp.headers.get('content-length') || 0);
    if (lenHeader > MAX_SEGMENT_BYTES) return false;

    const buf = await resp.clone().arrayBuffer();
    if (buf.byteLength === 0 || buf.byteLength > MAX_SEGMENT_BYTES) return false;

    const headers = new Headers(resp.headers);
    headers.set('X-ZoneStream-SW-Cached-At', String(Date.now()));
    const storable = new Response(buf, {
      status: resp.status,
      statusText: resp.statusText,
      headers,
    });
    await safeCachePut(STREAM_SEGMENT_CACHE, url, storable, MAX_SEGMENT_ENTRIES);
    return true;
  } catch {
    return false;
  }
}

async function broadcastToClients(payload: unknown): Promise<void> {
  try {
    const list = await sw.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of list) {
      c.postMessage(payload);
    }
  } catch {
    // Ignore broadcast failure
  }
}

async function precacheHlsTree(options: {
  manifestUrl: string;
  episodeApiUrl?: string;
  subtitleUrls?: string[];
  maxSegments?: number;
}): Promise<{ manifestCached: boolean; cachedSegments: number; totalTargetSegments: number }> {
  const maxSegments = Math.max(0, Math.min(30, Number(options.maxSegments ?? 4)));
  const normalizedManifestUrl = normalizeProxyAssetUrl(options.manifestUrl, sw.location.origin);
  if (!normalizedManifestUrl) {
    return { manifestCached: false, cachedSegments: 0, totalTargetSegments: 0 };
  }

  // 1. Ensure episode API metadata and subtitles are cached for offline launches
  if (options.episodeApiUrl) {
    const absEpUrl = normalizeProxyAssetUrl(options.episodeApiUrl, sw.location.origin);
    if (absEpUrl) {
      try {
        const metaCache = await sw.caches.open(STREAM_META_CACHE);
        const existingMeta = await metaCache.match(absEpUrl);
        if (!existingMeta) {
          const epResp = await fetchWithTimeout(absEpUrl, 8_000);
          if (epResp.ok) {
            await safeCachePut(STREAM_META_CACHE, absEpUrl, epResp, MAX_META_ENTRIES);
          }
        }
      } catch {
        // Best-effort metadata precache
      }
    }
  }

  if (Array.isArray(options.subtitleUrls)) {
    await Promise.allSettled(
      options.subtitleUrls.slice(0, 6).map(async (subUrl) => {
        const absSub = normalizeProxyAssetUrl(subUrl, sw.location.origin);
        if (!absSub) return;
        const metaCache = await sw.caches.open(STREAM_META_CACHE);
        if (await metaCache.match(absSub)) return;
        const resp = await fetchWithTimeout(absSub, 6_000);
        if (resp.ok) {
          await safeCachePut(STREAM_META_CACHE, absSub, resp, MAX_META_ENTRIES);
        }
      })
    );
  }

  // 2. Fetch & cache master/child manifests aggressively
  const fetchOrGetManifestText = async (targetUrl: string): Promise<string> => {
    const manifestCache = await sw.caches.open(STREAM_MANIFEST_CACHE);
    const cached = await manifestCache.match(targetUrl);
    if (cached) {
      return await cached.clone().text();
    }
    const resp = await fetchWithTimeout(targetUrl, 15_000);
    if (!resp.ok) return '';
    const text = await resp.clone().text();
    if (!text.trim().startsWith('#EXTM3U')) return '';
    const stamped = await stampManifestResponse(resp);
    await safeCachePut(STREAM_MANIFEST_CACHE, targetUrl, stamped, MAX_MANIFEST_ENTRIES);
    return text;
  };

  let mediaManifestUrl = normalizedManifestUrl;
  let manifestText = await fetchOrGetManifestText(mediaManifestUrl);
  if (!manifestText) {
    return { manifestCached: false, cachedSegments: 0, totalTargetSegments: 0 };
  }

  let parsed = parseManifestAssets(manifestText, mediaManifestUrl);
  if (parsed.isMaster && parsed.childManifests.length > 0) {
    // Pick the primary (highest-priority) variant listed first in master playlist
    mediaManifestUrl = parsed.childManifests[0];
    const childText = await fetchOrGetManifestText(mediaManifestUrl);
    if (childText) {
      manifestText = childText;
      parsed = parseManifestAssets(childText, mediaManifestUrl);
    }
  }

  // 3. Always cache AES-128 decryption keys & fMP4 init maps first
  await Promise.allSettled([
    ...parsed.keyUrls.map((u) => cacheSegmentIfSmallAndValid(u, 10_000)),
    ...parsed.mapUrls.map((u) => cacheSegmentIfSmallAndValid(u, 12_000)),
  ]);

  const targetSegments = parsed.segmentUrls.slice(0, maxSegments);
  let cachedSegments = 0;

  // Cache segments sequentially in small batches of 2 to keep connection stable without saturating bandwidth
  for (let i = 0; i < targetSegments.length; i += 2) {
    const batch = targetSegments.slice(i, i + 2);
    const results = await Promise.all(batch.map((segUrl) => cacheSegmentIfSmallAndValid(segUrl, 24_000)));
    cachedSegments += results.filter(Boolean).length;
    void broadcastToClients({
      type: 'HLS_PRECACHE_PROGRESS',
      manifestUrl: normalizedManifestUrl,
      cachedSegments,
      totalTargetSegments: targetSegments.length,
      manifestCached: true,
      done: i + 2 >= targetSegments.length,
    });
  }

  if (targetSegments.length === 0) {
    void broadcastToClients({
      type: 'HLS_PRECACHE_PROGRESS',
      manifestUrl: normalizedManifestUrl,
      cachedSegments: 0,
      totalTargetSegments: 0,
      manifestCached: true,
      done: true,
    });
  }

  return {
    manifestCached: true,
    cachedSegments,
    totalTargetSegments: targetSegments.length,
  };
}

function revalidateManifestInBackground(request: Request, cacheKey: string): Promise<Response | null> {
  const existing = inFlightManifestRevalidations.get(cacheKey);
  if (existing) return existing;

  const task = (async () => {
    try {
      const networkResp = await fetchWithTimeout(request, 12_000);
      if (!networkResp.ok) return null;
      const cloned = networkResp.clone();
      const ct = networkResp.headers.get('content-type') || '';
      const text = await cloned.text();
      if (isManifestContentType(ct) || text.trim().startsWith('#EXTM3U')) {
        const stamped = await stampManifestResponse(networkResp);
        await safeCachePut(STREAM_MANIFEST_CACHE, cacheKey, stamped.clone(), MAX_MANIFEST_ENTRIES);
        return stamped;
      }
      return networkResp;
    } catch {
      return null;
    } finally {
      inFlightManifestRevalidations.delete(cacheKey);
    }
  })();

  inFlightManifestRevalidations.set(cacheKey, task);
  return task;
}

async function handleHlsStreamRequest(request: Request, url: URL): Promise<Response> {
  const cacheKey = request.url;
  const manifestCache = await sw.caches.open(STREAM_MANIFEST_CACHE);
  const cachedManifest = await manifestCache.match(cacheKey);

  // 1. If we already have the stream manifest cached:
  if (cachedManifest) {
    const cachedAt = getCachedTimestamp(cachedManifest);
    const ageMs = cachedAt > 0 ? Date.now() - cachedAt : MANIFEST_FRESH_MS + 1;
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

    // Aggressive Stale-While-Revalidate: return cached manifest in 0ms when fresh or offline
    if (isOffline || ageMs <= MANIFEST_FRESH_MS) {
      if (!isOffline) {
        void revalidateManifestInBackground(request, cacheKey);
      }
      return cachedManifest;
    }

    // Slightly older cached manifest while online: race network up to 2.4s, fall back to cached on slow/unstable network
    try {
      const freshResp = await Promise.race([
        fetchWithTimeout(request, MANIFEST_STALE_RACE_MS),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), MANIFEST_STALE_RACE_MS)),
      ]);
      if (freshResp && freshResp.ok) {
        const ct = freshResp.headers.get('content-type') || '';
        const textCheck = await freshResp.clone().text();
        if (isManifestContentType(ct) || textCheck.trim().startsWith('#EXTM3U')) {
          const stamped = await stampManifestResponse(freshResp);
          await safeCachePut(STREAM_MANIFEST_CACHE, cacheKey, stamped.clone(), MAX_MANIFEST_ENTRIES);
          return stamped;
        }
        return freshResp;
      }
    } catch {
      // Unstable connection -> fall through to reliable cached manifest
    }
    return cachedManifest;
  }

  // 2. Check cached media segment / AES decryption key / init map (Cache-First for offline & seek resilience)
  const segCache = await sw.caches.open(STREAM_SEGMENT_CACHE);
  const cachedSeg = await segCache.match(cacheKey);
  if (cachedSeg) {
    return cachedSeg;
  }

  // 3. Cold network fetch: classify response dynamically into manifest cache vs segment cache
  try {
    const networkResp = await fetch(request);
    if (!networkResp.ok || networkResp.status === 206) {
      return networkResp;
    }

    const ct = (networkResp.headers.get('content-type') || '').toLowerCase();
    const innerUrl = getProxyInnerUrl(url).toLowerCase();
    const isLikelyManifest =
      isDirectManifestUrl(url) ||
      /\.m3u8(\?|$)/i.test(innerUrl) ||
      isManifestContentType(ct);

    if (isLikelyManifest) {
      const text = await networkResp.clone().text();
      if (text.trim().startsWith('#EXTM3U') || isManifestContentType(ct)) {
        const stamped = await stampManifestResponse(networkResp);
        await safeCachePut(STREAM_MANIFEST_CACHE, cacheKey, stamped.clone(), MAX_MANIFEST_ENTRIES);

        // Background auto-warm AES keys & init maps referenced in newly cached media playlists
        const parsed = parseManifestAssets(text, cacheKey);
        if (parsed.keyUrls.length > 0 || parsed.mapUrls.length > 0) {
          void Promise.allSettled([
            ...parsed.keyUrls.map((u) => cacheSegmentIfSmallAndValid(u, 10_000)),
            ...parsed.mapUrls.map((u) => cacheSegmentIfSmallAndValid(u, 12_000)),
          ]);
        }
        return stamped;
      }
      return networkResp;
    }

    // Clone & inspect binary size before persisting segment/AES key into CacheStorage
    const lenHeader = Number(networkResp.headers.get('content-length') || 0);
    if (lenHeader === 0 || lenHeader <= MAX_SEGMENT_BYTES) {
      const respClone = networkResp.clone();
      void (async () => {
        try {
          const buf = await respClone.arrayBuffer();
          if (buf.byteLength > 0 && buf.byteLength <= MAX_SEGMENT_BYTES) {
            const headers = new Headers(respClone.headers);
            headers.set('X-ZoneStream-SW-Cached-At', String(Date.now()));
            const storable = new Response(buf, {
              status: respClone.status,
              statusText: respClone.statusText,
              headers,
            });
            await safeCachePut(STREAM_SEGMENT_CACHE, cacheKey, storable, MAX_SEGMENT_ENTRIES);
          }
        } catch {
          // Ignore background segment cache error
        }
      })();
    }

    return networkResp;
  } catch {
    // Last-resort fallback check if connection dropped mid-flight
    const retryManifest = await manifestCache.match(cacheKey);
    if (retryManifest) return retryManifest;
    const retrySeg = await segCache.match(cacheKey);
    if (retrySeg) return retrySeg;
    return new Response('Stream manifest/segment unavailable offline', {
      status: 503,
      statusText: 'Service Unavailable (Offline)',
    });
  }
}

async function networkFirstWithCache(
  request: Request,
  cacheName: string,
  maxEntries: number,
  cachedRaceMs = 4_500,
  offlineFallbackUrl?: string,
  coldTimeoutMs = 18_000
): Promise<Response> {
  const cache = await sw.caches.open(cacheName);
  const cached = await cache.match(request);
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

  if (isOffline && cached) {
    return cached;
  }

  const networkPromise = fetchWithTimeout(request, coldTimeoutMs)
    .then(async (netResp) => {
      if (netResp && netResp.ok) {
        await safeCachePut(cacheName, request, netResp.clone(), maxEntries);
      }
      return netResp;
    })
    .catch(() => null);

  if (cached) {
    // When we already have a cached copy, serve it immediately if the network is slow (> cachedRaceMs)
    // while letting networkPromise finish in the background to refresh the cache.
    const winner = await Promise.race([
      networkPromise,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), cachedRaceMs)),
    ]);
    if (winner && (winner.ok || winner.status < 500)) {
      return winner;
    }
    return cached;
  }

  // Cold cache while online: wait for full network response up to coldTimeoutMs instead of synthesizing 503 at 2.5s
  const coldResp = await networkPromise;
  if (coldResp) {
    return coldResp;
  }

  if (offlineFallbackUrl) {
    const shellCache = await sw.caches.open(SHELL_CACHE);
    const shellMatch = await shellCache.match(offlineFallbackUrl);
    if (shellMatch) return shellMatch;
    const precacheMatch = await sw.caches.match(offlineFallbackUrl);
    if (precacheMatch) return precacheMatch;
  }
  return new Response(JSON.stringify({ ok: false, offline: true, error: 'Offline' }), {
    status: 503,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function cacheFirstWithBackgroundRefresh(
  request: Request,
  cacheName: string,
  maxEntries: number
): Promise<Response> {
  const cache = await sw.caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) {
    return cached;
  }
  try {
    const netResp = await fetch(request);
    if (netResp && (netResp.ok || netResp.type === 'opaque')) {
      await safeCachePut(cacheName, request, netResp.clone(), maxEntries);
    }
    return netResp;
  } catch {
    return new Response('', { status: 504 });
  }
}

async function staleWhileRevalidate(
  request: Request,
  cacheName: string,
  maxEntries: number
): Promise<Response> {
  const cache = await sw.caches.open(cacheName);
  const cached = await cache.match(request);
  const fetchPromise = fetch(request)
    .then(async (netResp) => {
      if (netResp && (netResp.ok || netResp.type === 'opaque')) {
        await safeCachePut(cacheName, request, netResp.clone(), maxEntries);
      }
      return netResp;
    })
    .catch(() => null);

  if (cached) {
    void fetchPromise;
    return cached;
  }
  const netResp = await fetchPromise;
  return netResp || new Response('', { status: 504 });
}

sw.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const urls = Array.from(new Set(PRECACHE_LIST.map(getUrlString).filter(Boolean)));
        if (urls.length > 0) {
          const cache = await sw.caches.open(PRECACHE_NAME);
          await Promise.allSettled(urls.map((u) => cache.add(u)));
        }
        const shellCache = await sw.caches.open(SHELL_CACHE);
        await shellCache.add('/').catch(() => {});
      } catch {
        // Non-fatal precache skip in dev mode
      }
      await sw.skipWaiting();
    })()
  );
});

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await sw.caches.keys();
        await Promise.all(
          keys
            .filter((k) => k.startsWith(CACHE_PREFIX) && !ACTIVE_CACHES.has(k))
            .map((k) => sw.caches.delete(k))
        );
      } catch {
        // Ignore cleanup failure
      }
      await sw.clients.claim();
    })()
  );
});

sw.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'SKIP_WAITING') {
    void sw.skipWaiting();
    return;
  }

  if (data.type === 'PRECACHE_HLS_STREAM' && typeof data.manifestUrl === 'string') {
    event.waitUntil(
      precacheHlsTree({
        manifestUrl: data.manifestUrl,
        episodeApiUrl: typeof data.episodeApiUrl === 'string' ? data.episodeApiUrl : undefined,
        subtitleUrls: Array.isArray(data.subtitleUrls) ? data.subtitleUrls : undefined,
        maxSegments: typeof data.maxSegments === 'number' ? data.maxSegments : 4,
      })
    );
    return;
  }

  if (data.type === 'GET_STREAM_CACHE_STATUS') {
    event.waitUntil(
      (async () => {
        try {
          const manifestCache = await sw.caches.open(STREAM_MANIFEST_CACHE);
          const segCache = await sw.caches.open(STREAM_SEGMENT_CACHE);
          const manifestKeys = await manifestCache.keys();
          const segKeys = await segCache.keys();
          let manifestCached = false;
          if (typeof data.manifestUrl === 'string' && data.manifestUrl) {
            const abs = normalizeProxyAssetUrl(data.manifestUrl, sw.location.origin);
            if (abs) {
              manifestCached = Boolean(await manifestCache.match(abs));
            }
          }
          const reply = {
            type: 'STREAM_CACHE_STATUS',
            requestId: data.requestId,
            manifestUrl: data.manifestUrl || '',
            manifestCached,
            totalCachedManifests: manifestKeys.length,
            totalCachedSegments: segKeys.length,
          };
          if (event.source && typeof event.source.postMessage === 'function') {
            event.source.postMessage(reply);
          } else {
            await broadcastToClients(reply);
          }
        } catch {
          // Ignore status error
        }
      })()
    );
  }
});

sw.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Never intercept Vite internal dev modules, WebSockets, auth, billing, or social endpoints
  if (
    isSameOrigin(url) &&
    (url.pathname.startsWith('/@vite') ||
      url.pathname.startsWith('/@react-refresh') ||
      url.pathname.startsWith('/src/') ||
      url.pathname.startsWith('/node_modules/') ||
      url.pathname.startsWith('/api/auth') ||
      url.pathname.startsWith('/api/billing') ||
      url.pathname.startsWith('/api/social') ||
      url.pathname.startsWith('/ws'))
  ) {
    return;
  }

  // 1. Aggressive HLS Stream Manifest & Segment Caching
  if (isHlsProxyRequest(url) || isDirectManifestUrl(url)) {
    event.respondWith(handleHlsStreamRequest(request, url));
    return;
  }

  // 2. Subtitle tracks (.vtt / /api/stream/sub-vtt): Cache-First for instant offline subtitles
  if (isSubtitleRequest(url)) {
    event.respondWith(cacheFirstWithBackgroundRefresh(request, STREAM_META_CACHE, MAX_META_ENTRIES));
    return;
  }

  // 3. Episode, Detail, Mirror-Source & Server Resolution APIs: Network-First (4.5s cached race, 18s cold timeout)
  if (isStreamMetaRequest(url)) {
    event.respondWith(
      networkFirstWithCache(request, STREAM_META_CACHE, MAX_META_ENTRIES, 4_500, undefined, 18_000)
    );
    return;
  }

  // 4. Home, Schedule & Catalog Feeds: Network-First (5s cached race, 15s cold timeout)
  if (isFeedRequest(url)) {
    event.respondWith(
      networkFirstWithCache(request, FEED_CACHE, MAX_FEED_ENTRIES, 5_000, undefined, 15_000)
    );
    return;
  }

  // 5. HD Posters: Cache-First
  if (isPosterRequest(url)) {
    event.respondWith(cacheFirstWithBackgroundRefresh(request, POSTERS_CACHE, MAX_POSTER_ENTRIES));
    return;
  }

  // 6. SPA Navigation Requests (offline /watch, /detail, /catalog, /library, /)
  if (request.mode === 'navigate' && isSameOrigin(url)) {
    event.respondWith(networkFirstWithCache(request, SHELL_CACHE, 20, 4_500, '/', 12_000));
    return;
  }

  // 7. Precached build assets & fonts
  if (isFontOrStaticAsset(url)) {
    event.respondWith(staleWhileRevalidate(request, ASSETS_CACHE, MAX_ASSET_ENTRIES));
    return;
  }
});
