// ==========================================
// MODERN BLOCKBUSTER CINEMA ENGINE (2015–2026 FULL HD 1080p)
// Powered by Accel/YTS 78,000+ Movie Catalog (sorted by real global popularity)
// + Stremio Cinemeta Metadata & Widescreen Backdrop Enrichment
// 100% Official Studio Theatrical Posters & Multi-Server 1080p Full HD Streams
// ==========================================

const YTS_API_BASES = [
  'https://movies-api.accel.li/api/v2',
  'https://yts.lt/api/v2',
  'https://yts.bz/api/v2',
];
const CINEMETA_BASE = 'https://v3-cinemeta.strem.io';
const METAHUB_POSTER = (imdbId: string) =>
  `https://images.metahub.space/poster/medium/${encodeURIComponent(imdbId)}/img`;
const METAHUB_BACKDROP = (imdbId: string) =>
  `https://images.metahub.space/background/medium/${encodeURIComponent(imdbId)}/img`;
const ARCHIVE_METADATA_URL = 'https://archive.org/metadata';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const BLOCKED_CONTENT_REGEX =
  /\b(porn|xxx|hentai|sexploitation|erotica|nsfw|fetish|onlyfans|adult\s+video|hardcore\s+sex|sperm\w*|untitled\s+.*thriller|untitled\s+.*project|big\s+fat\s+quiz|making\s+of\s+stranger|up\s+close\s+with|live\s+in\s+mexico)\b/i;

const YTS_GENRE_MAP: Record<string, string> = {
  action: 'action',
  adventure: 'adventure',
  animation: 'animation',
  comedy: 'comedy',
  crime: 'crime',
  drama: 'drama',
  family: 'family',
  fantasy: 'fantasy',
  historical: 'history',
  history: 'history',
  horror: 'horror',
  'martial-arts': 'action',
  music: 'music',
  mystery: 'mystery',
  romance: 'romance',
  'sci-fi': 'sci-fi',
  thriller: 'thriller',
  war: 'war',
};

const ASIAN_LANGS = new Set(['ko', 'ja', 'zh', 'cn', 'yue', 'id', 'hi', 'th', 'vi', 'tl', 'ms', 'ta', 'te']);
const EUROPE_LANGS = new Set(['fr', 'es', 'de', 'it', 'sv', 'da', 'no', 'fi', 'nl', 'pl', 'pt', 'ru', 'cs', 'is']);

export interface WorldMovieCard {
  id: string;
  identifier: string;
  imdbId?: string;
  tmdbId?: string;
  type: 'movie';
  title: string;
  poster: string;
  backdrop?: string;
  status: string;
  rating: string;
  episodeLabel: string;
  isNew: boolean;
  releaseDate: string;
  genres: string[];
  year?: string;
  country?: string;
  language?: string;
}

export interface WorldMovieSubtitle {
  lang: 'id' | 'en' | 'ja' | 'zh';
  label: string;
  url: string;
}

export interface WorldMovieServer {
  name: string;
  url: string;
  quality: string;
  streamType: 'mp4' | 'hls' | 'embed';
}

export interface WorldMovieDetail {
  id: string;
  identifier: string;
  imdbId?: string;
  tmdbId?: string;
  type: 'movie';
  title: string;
  altTitle: string;
  poster: string;
  backdrop: string;
  hasWideBanner: boolean;
  rating: string;
  status: string;
  studio: string;
  duration: string;
  released: string;
  synopsis: string;
  genres: string[];
  episodes: Array<{
    episodeId: string;
    title: string;
    episodeNumber: string;
    releaseDate?: string;
  }>;
  servers: WorldMovieServer[];
  subtitles?: WorldMovieSubtitle[];
  seasons: WorldMovieCard[];
}

const catalogCache = new Map<string, { expiresAt: number; data: WorldMovieCard[] }>();
const metaCache = new Map<string, { expiresAt: number; data: any }>();
const detailCache = new Map<string, { expiresAt: number; data: WorldMovieDetail }>();
const playbackCache = new Map<
  string,
  { expiresAt: number; servers: WorldMovieServer[]; subtitles: WorldMovieSubtitle[] }
>();
const movieCardRegistry = new Map<string, WorldMovieCard>();

function stripHtmlTags(raw: unknown): string {
  const s = Array.isArray(raw) ? raw.join(' ') : String(raw || '');
  return s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeImdbId(raw: unknown): string {
  const m = String(raw || '').match(/(tt\d{5,10})/i);
  return m ? m[1].toLowerCase() : '';
}

function extractYear(raw: unknown): string {
  const m = String(raw || '').match(/\b(19[9]\d|20[0-2]\d)\b/);
  return m ? m[1] : '';
}

export function extractArchiveIdentifier(rawId: string): string {
  return String(rawId || '')
    .trim()
    .replace(/^ia-/i, '')
    .replace(/-episode-\d+.*$/i, '');
}

export function extractMovieImdbId(rawId: string): string {
  const cleaned = String(rawId || '')
    .trim()
    .replace(/^mv-/i, '')
    .replace(/-episode-\d+.*$/i, '');
  return normalizeImdbId(cleaned);
}

function deterministicRating(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) % 1000;
  }
  return (7.1 + (h % 180) / 100).toFixed(1);
}

function buildSandboxSafeFallbackServers(
  imdbId: string,
  tmdbId?: string
): WorldMovieServer[] {
  const servers: WorldMovieServer[] = [];
  if (tmdbId && /^\d+$/.test(tmdbId)) {
    servers.push({
      name: 'Mirror NontonGo HD (Sub Indo)',
      url: `https://www.nontongo.win/embed/movie/${encodeURIComponent(tmdbId)}`,
      quality: '1080p Full HD',
      streamType: 'embed',
    });
    servers.push({
      name: 'Mirror Cinema 1080p HD',
      url: `https://111movies.net/movie/${encodeURIComponent(tmdbId)}`,
      quality: '1080p Full HD',
      streamType: 'embed',
    });
  } else {
    servers.push({
      name: 'Mirror Cadangan 1080p HD',
      url: `https://www.2embed.stream/embed/movie/${encodeURIComponent(imdbId)}`,
      quality: '1080p Full HD',
      streamType: 'embed',
    });
  }
  return servers;
}

async function fetchTextFast(
  url: string,
  referer?: string,
  timeoutMs = 4500
): Promise<{ ok: boolean; status: number; text: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': UA,
        Accept: 'text/html,application/vnd.apple.mpegurl,*/*',
        ...(referer ? { Referer: referer } : {}),
      },
    });
    const text = resp.ok ? await resp.text() : '';
    return { ok: resp.ok, status: resp.status, text };
  } catch {
    return { ok: false, status: 0, text: '' };
  } finally {
    clearTimeout(timer);
  }
}

function parseHlsResolution(m3u8Text: string): { width: number; height: number; quality: string } {
  let maxWidth = 0;
  let maxHeight = 0;
  for (const m of m3u8Text.matchAll(/RESOLUTION=(\d+)x(\d+)/gi)) {
    const w = Number(m[1]) || 0;
    const h = Number(m[2]) || 0;
    if (w > maxWidth) {
      maxWidth = w;
      maxHeight = h;
    }
  }
  if (maxWidth >= 3000 || maxHeight >= 1800) {
    return { width: maxWidth, height: maxHeight, quality: '4K Ultra HD' };
  }
  if (maxWidth >= 1700 || maxHeight >= 800) {
    return { width: maxWidth, height: maxHeight, quality: '1080p Full HD' };
  }
  if (maxWidth >= 1200 || maxHeight >= 600) {
    return { width: maxWidth, height: maxHeight, quality: '720p HD' };
  }
  return { width: maxWidth, height: maxHeight, quality: 'HD Auto' };
}

async function extractDirectHlsMovieServers(
  imdbId: string,
  tmdbId?: string
): Promise<WorldMovieServer[]> {
  const candidates = Array.from(
    new Set([tmdbId && /^\d+$/.test(tmdbId) ? tmdbId : '', imdbId].filter(Boolean))
  );

  let streamData: any = null;
  for (const idCandidate of candidates) {
    const pageRes = await fetchTextFast(
      `https://www.2embed.stream/movie/${encodeURIComponent(idCandidate)}`,
      'https://www.2embed.stream/',
      5000
    );
    if (!pageRes.ok || !pageRes.text.includes('__STREAM_DATA__')) continue;
    const match = pageRes.text.match(/window\.__STREAM_DATA__\s*=\s*(\{[\s\S]*?\});\s*\n/);
    if (!match) continue;
    try {
      const parsed = JSON.parse(match[1]);
      if (parsed && (parsed.sources || parsed.poster_sources)) {
        streamData = parsed;
        break;
      }
    } catch {
      // Try next id candidate
    }
  }

  if (!streamData) return [];

  const rawSourceMap = (streamData.sources || streamData.poster_sources || {}) as Record<
    string,
    { url?: string; file?: string; label?: string; type?: string }
  >;

  const entries = Object.entries(rawSourceMap)
    .map(([key, src]) => {
      const rawUrl = String(src?.url || src?.file || '')
        .split('#')[0]
        .trim();
      return {
        key,
        label: stripHtmlTags(src?.label || key),
        rawUrl,
      };
    })
    .filter((e) => /^https?:\/\//i.test(e.rawUrl));

  // Verify every candidate .m3u8 in parallel with a 4.2s timeout so 1080p primary streams succeed while dead 502/504 mirrors are discarded
  const checked = await Promise.all(
    entries.map(async (entry, idx) => {
      const res = await fetchTextFast(entry.rawUrl, 'https://www.2embed.stream/', 4200);
      if (!res.ok || !res.text.trim().startsWith('#EXTM3U')) {
        return null;
      }
      const resInfo = parseHlsResolution(res.text);
      return {
        idx,
        width: resInfo.width,
        quality: resInfo.quality,
        rawUrl: entry.rawUrl,
        label: entry.label,
      };
    })
  );

  const healthy = checked
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .sort((a, b) => b.width - a.width || a.idx - b.idx);

  return healthy.map((item, idx) => ({
    name:
      idx === 0
        ? `Server Utama ${item.quality}`
        : `Server Cadangan ${idx + 1} (${item.quality})`,
    url: `/api/stream/hls-proxy?url=${encodeURIComponent(item.rawUrl)}`,
    quality: item.quality,
    streamType: 'hls',
  }));
}

async function fetchMovieSubtitles(imdbId: string): Promise<WorldMovieSubtitle[]> {
  const cleanId = normalizeImdbId(imdbId);
  if (!cleanId) return [];
  const json = await fetchJsonFast<{ subtitles?: Array<Record<string, any>> }>(
    `https://opensubtitles-v3.strem.io/subtitles/movie/${encodeURIComponent(cleanId)}.json`,
    3000
  );
  const rawSubs = Array.isArray(json?.subtitles) ? json.subtitles : [];
  if (rawSubs.length === 0) return [];

  const langDefs: Array<{ code: 'id' | 'en' | 'ja' | 'zh'; label: string; re: RegExp }> = [
    { code: 'id', label: 'Sub Indo', re: /^(ind|id)$/i },
    { code: 'en', label: 'Sub English', re: /^(eng|en)$/i },
    { code: 'ja', label: 'Sub Jepang', re: /^(jpn|ja)$/i },
    { code: 'zh', label: 'Sub Mandarin', re: /^(zho|chi|zh|zht)$/i },
  ];

  const scoreSub = (s: Record<string, any>): number => {
    const name = `${s.subtitleFileName || ''} ${s.movieReleaseName || ''} ${s.releaseFormat || ''}`.toLowerCase();
    let score = 0;
    if (/trailer|teaser|sample/i.test(name)) return -1000;
    if (/\b(cam|hdts|telesync|ts|telecine)\b/i.test(name)) score -= 200;
    if (/bluray|blu-ray|bdrip|brrip|web-dl|webdl|webrip|1080p|2160p/i.test(name)) score += 100;
    if (/720p/i.test(name)) score += 40;
    return score;
  };

  const out: WorldMovieSubtitle[] = [];
  for (const def of langDefs) {
    const matching = rawSubs
      .filter((s) => def.re.test(String(s?.lang || '')) && /^https?:\/\//i.test(String(s?.url || '')))
      .sort((a, b) => scoreSub(b) - scoreSub(a));
    const best = matching[0];
    if (best && scoreSub(best) > -500) {
      out.push({
        lang: def.code,
        label: def.label,
        url: `/api/stream/sub-vtt?url=${encodeURIComponent(String(best.url))}`,
      });
    }
  }
  return out;
}

export async function fetchWorldMoviePlayback(rawId: string): Promise<WorldMovieDetail | null> {
  const detail = await fetchWorldMovieDetail(rawId, { skipRelated: true });
  if (!detail) return null;
  if (/^ia-/i.test(String(rawId || '').trim()) || !detail.imdbId) {
    return detail;
  }

  const cacheKey = detail.imdbId;
  const cached = playbackCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      ...detail,
      servers: cached.servers,
      subtitles: cached.subtitles,
    };
  }

  const [hlsRes, subsRes] = await Promise.allSettled([
    extractDirectHlsMovieServers(detail.imdbId, detail.tmdbId),
    fetchMovieSubtitles(detail.imdbId),
  ]);

  const directHls = hlsRes.status === 'fulfilled' ? hlsRes.value : [];
  const subtitles = subsRes.status === 'fulfilled' ? subsRes.value : [];
  const fallbacks = buildSandboxSafeFallbackServers(detail.imdbId, detail.tmdbId);
  const combinedServers: WorldMovieServer[] = [...directHls, ...fallbacks];

  playbackCache.set(cacheKey, {
    expiresAt: Date.now() + (directHls.length > 0 ? 4 * 60 * 1000 : 45 * 1000),
    servers: combinedServers,
    subtitles,
  });

  return {
    ...detail,
    servers: combinedServers,
    subtitles,
  };
}

export async function fetchAlternativeMovieCdnServers(
  rawId: string,
  excludeUrls: string[] = []
): Promise<WorldMovieServer[]> {
  if (/^ia-/i.test(String(rawId || '').trim())) {
    return [];
  }
  const detail = await fetchWorldMovieDetail(rawId, { skipRelated: true });
  const imdbId = detail?.imdbId || extractMovieImdbId(rawId);
  if (!imdbId) return [];

  const excludeSet = new Set(
    excludeUrls.map((u) => String(u || '').trim().toLowerCase()).filter(Boolean)
  );
  const tmdbId = detail?.tmdbId;

  // Fetch fresh direct HLS streams (bypassing playbackCache in case the active CDN link expired or 404ed)
  const freshDirect = await extractDirectHlsMovieServers(imdbId, tmdbId).catch(() => []);
  const altCdns: WorldMovieServer[] = [];
  const seen = new Set<string>();

  const pushIfNew = (srv: WorldMovieServer) => {
    const key = srv.url.trim().toLowerCase();
    if (!key || excludeSet.has(key) || seen.has(key)) return;
    seen.add(key);
    altCdns.push(srv);
  };

  for (const s of freshDirect) {
    pushIfNew({
      ...s,
      name: s.name.includes('CDN') ? s.name : `${s.name} (Alternative CDN)`,
    });
  }

  if (tmdbId && /^\d+$/.test(tmdbId)) {
    pushIfNew({
      name: 'Mirror CDN MultiEmbed 1080p',
      url: `https://multiembed.mov/directstream.php?video_id=${encodeURIComponent(tmdbId)}&tmdb=1`,
      quality: '1080p Full HD',
      streamType: 'embed',
    });
    pushIfNew({
      name: 'Mirror CDN NontonGo 1080p',
      url: `https://www.nontongo.win/embed/movie/${encodeURIComponent(tmdbId)}`,
      quality: '1080p Full HD',
      streamType: 'embed',
    });
    pushIfNew({
      name: 'Mirror CDN 111Movies 1080p',
      url: `https://111movies.net/movie/${encodeURIComponent(tmdbId)}`,
      quality: '1080p Full HD',
      streamType: 'embed',
    });
  }

  pushIfNew({
    name: 'Mirror CDN MultiEmbed IMDb 1080p',
    url: `https://multiembed.mov/directstream.php?video_id=${encodeURIComponent(imdbId)}`,
    quality: '1080p Full HD',
    streamType: 'embed',
  });
  pushIfNew({
    name: 'Mirror CDN 2Embed Stream 1080p',
    url: `https://www.2embed.stream/embed/movie/${encodeURIComponent(imdbId)}`,
    quality: '1080p Full HD',
    streamType: 'embed',
  });

  return altCdns;
}

async function fetchJsonFast<T = any>(url: string, timeoutMs = 4500): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': UA,
        Accept: 'application/json',
      },
    });
    if (!resp.ok) return null;
    const text = await resp.text();
    if (!text.trim().startsWith('{')) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchYtsApi<T = any>(endpointWithQuery: string): Promise<T | null> {
  for (const base of YTS_API_BASES) {
    const json = await fetchJsonFast<T>(`${base}${endpointWithQuery}`, 4200);
    if (json && (json as any).status === 'ok') {
      return json;
    }
  }
  return null;
}

async function fetchCinemetaMeta(imdbId: string): Promise<any | null> {
  const cleanId = normalizeImdbId(imdbId);
  if (!cleanId) return null;
  const cached = metaCache.get(cleanId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }
  const json = await fetchJsonFast<any>(
    `${CINEMETA_BASE}/meta/movie/${encodeURIComponent(cleanId)}.json`,
    4000
  );
  const meta = json?.meta || null;
  if (meta) {
    metaCache.set(cleanId, {
      expiresAt: Date.now() + 30 * 60 * 1000,
      data: meta,
    });
  }
  return meta;
}

function mapYtsMovieToCard(m: any, opts?: { minYear?: number; allowDoc?: boolean }): WorldMovieCard | null {
  const imdbId = normalizeImdbId(m?.imdb_code);
  const rawTitle = stripHtmlTags(m?.title_english || m?.title || '');
  if (!imdbId || !rawTitle || rawTitle.length < 2) return null;

  const yearNum = Number(m?.year) || 0;
  const minYear = opts?.minYear ?? 2005;
  if (yearNum > 0 && (yearNum < minYear || yearNum > 2026)) return null;

  const genres: string[] = Array.isArray(m?.genres)
    ? m.genres.map((g: any) => stripHtmlTags(g)).filter(Boolean).slice(0, 5)
    : [];
  if (!opts?.allowDoc && genres.includes('Documentary') && genres.length <= 2) return null;
  if (genres.some((g) => /^adult$/i.test(g))) return null;

  const checkStr = `${rawTitle} ${genres.join(' ')}`;
  if (BLOCKED_CONTENT_REGEX.test(checkStr)) return null;

  const ratingNum = Number(m?.rating);
  const rating =
    Number.isFinite(ratingNum) && ratingNum > 0
      ? ratingNum.toFixed(1)
      : deterministicRating(imdbId);

  const cover = String(m?.large_cover_image || m?.medium_cover_image || '').trim();
  const poster =
    cover && /^https?:\/\//i.test(cover) && !/noimage|placeholder/i.test(cover)
      ? cover
      : METAHUB_POSTER(imdbId);

  const bg = String(m?.background_image_original || m?.background_image || '').trim();
  const backdrop = bg && /^https?:\/\//i.test(bg) ? bg : METAHUB_BACKDROP(imdbId);

  const has1080 = Array.isArray(m?.torrents)
    ? m.torrents.some((t: any) => /1080|2160/i.test(String(t?.quality || '')))
    : true;
  const qualityLabel = has1080 ? '1080p Full HD' : 'Full HD';
  const yearStr = yearNum > 0 ? String(yearNum) : '';
  const displayTitle = yearStr && !rawTitle.includes(yearStr) ? `${rawTitle} (${yearStr})` : rawTitle;

  const card: WorldMovieCard = {
    id: `mv-${imdbId}`,
    identifier: imdbId,
    imdbId,
    type: 'movie',
    title: displayTitle,
    poster,
    backdrop,
    status: qualityLabel,
    rating,
    episodeLabel: yearStr ? `${yearStr} • 1080p` : '1080p Full HD',
    isNew: yearNum >= 2025,
    releaseDate: yearStr || '2026',
    genres: genres.length > 0 ? genres : ['Action', 'Film'],
    year: yearStr || undefined,
    language: String(m?.language || 'en').toLowerCase(),
  };

  movieCardRegistry.set(imdbId, card);
  return card;
}

async function fetchYtsList(
  queryString: string,
  ttlMs = 4 * 60 * 1000,
  minYear = 2005,
  allowDoc = false
): Promise<WorldMovieCard[]> {
  const cacheKey = `yts:${queryString}:${minYear}`;
  const cached = catalogCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const json = await fetchYtsApi<any>(`/list_movies.json?${queryString}`);
  const movies = Array.isArray(json?.data?.movies) ? json.data.movies : [];
  const cards: WorldMovieCard[] = [];
  const seen = new Set<string>();
  for (const m of movies) {
    const card = mapYtsMovieToCard(m, { minYear, allowDoc });
    if (!card || seen.has(card.id)) continue;
    seen.add(card.id);
    cards.push(card);
  }

  if (cards.length > 0) {
    catalogCache.set(cacheKey, {
      expiresAt: Date.now() + ttlMs,
      data: cards,
    });
  }
  return cards;
}

function mergeInterleaved(lists: WorldMovieCard[][], maxItems = 150): WorldMovieCard[] {
  const out: WorldMovieCard[] = [];
  const seen = new Set<string>();
  const maxLen = Math.max(0, ...lists.map((l) => l.length));
  for (let i = 0; i < maxLen && out.length < maxItems; i++) {
    for (const list of lists) {
      const item = list[i];
      if (!item || seen.has(item.id)) continue;
      seen.add(item.id);
      out.push(item);
      if (out.length >= maxItems) break;
    }
  }
  return out;
}

export async function fetchWorldMoviesHome(): Promise<{
  latestMovies: WorldMovieCard[];
  popularMovies: WorldMovieCard[];
}> {
  const [y2026Res, y2025Res, y2024Res, y2023Res, popRes, animRes] = await Promise.allSettled([
    fetchYtsList('query_term=2026&sort_by=download_count&minimum_rating=6&limit=25', 3 * 60 * 1000, 2026),
    fetchYtsList('query_term=2025&sort_by=download_count&minimum_rating=6&limit=35', 3 * 60 * 1000, 2025),
    fetchYtsList('query_term=2024&sort_by=download_count&minimum_rating=6&limit=35', 5 * 60 * 1000, 2024),
    fetchYtsList('query_term=2023&sort_by=download_count&minimum_rating=6&limit=25', 8 * 60 * 1000, 2023),
    fetchYtsList('sort_by=download_count&minimum_rating=6.5&limit=40&page=1', 5 * 60 * 1000, 2012),
    fetchYtsList('genre=animation&sort_by=download_count&minimum_rating=6.5&limit=20&page=1', 8 * 60 * 1000, 2014),
  ]);

  const y2026 = y2026Res.status === 'fulfilled' ? y2026Res.value : [];
  const y2025 = y2025Res.status === 'fulfilled' ? y2025Res.value : [];
  const y2024 = y2024Res.status === 'fulfilled' ? y2024Res.value : [];
  const y2023 = y2023Res.status === 'fulfilled' ? y2023Res.value : [];
  const pop = popRes.status === 'fulfilled' ? popRes.value : [];
  const anim = animRes.status === 'fulfilled' ? animRes.value : [];

  const latestMovies = mergeInterleaved([y2026, y2025, y2024], 50);
  const popularMovies = mergeInterleaved([y2025, y2026, y2024, pop, y2023, anim], 120);

  return {
    latestMovies,
    popularMovies,
  };
}

export async function browseWorldMovies(options: {
  page?: number;
  genre?: string;
  region?: string;
  query?: string;
  sort?: 'latest' | 'popular';
}): Promise<WorldMovieCard[]> {
  const page = Math.max(1, Number(options.page) || 1);
  const genre = String(options.genre || '').trim().toLowerCase();
  const region = String(options.region || '').trim().toLowerCase();
  const query = String(options.query || '').trim();

  if (query) {
    const encodedQ = encodeURIComponent(query);
    const [ytsHits, cmHits] = await Promise.allSettled([
      fetchYtsList(`query_term=${encodedQ}&sort_by=download_count&limit=50&page=${page}`, 2 * 60 * 1000, 1995, true),
      page === 1
        ? fetchJsonFast<any>(`${CINEMETA_BASE}/catalog/movie/top/search=${encodedQ}.json`, 3500)
        : Promise.resolve(null),
    ]);

    const out: WorldMovieCard[] = [];
    const seen = new Set<string>();
    if (ytsHits.status === 'fulfilled') {
      for (const c of ytsHits.value) {
        if (!seen.has(c.id)) {
          seen.add(c.id);
          out.push(c);
        }
      }
    }
    if (cmHits.status === 'fulfilled' && Array.isArray(cmHits.value?.metas)) {
      for (const m of cmHits.value.metas) {
        const imdbId = normalizeImdbId(m?.imdb_id || m?.id);
        const name = stripHtmlTags(m?.name || '');
        if (!imdbId || !name || seen.has(`mv-${imdbId}`)) continue;
        if (BLOCKED_CONTENT_REGEX.test(name)) continue;
        const yr = extractYear(m?.releaseInfo || m?.year);
        const rNum = parseFloat(String(m?.imdbRating || ''));
        seen.add(`mv-${imdbId}`);
        out.push({
          id: `mv-${imdbId}`,
          identifier: imdbId,
          imdbId,
          type: 'movie',
          title: yr && !name.includes(yr) ? `${name} (${yr})` : name,
          poster: METAHUB_POSTER(imdbId),
          backdrop: METAHUB_BACKDROP(imdbId),
          status: '1080p Full HD',
          rating: Number.isFinite(rNum) && rNum > 0 ? rNum.toFixed(1) : deterministicRating(imdbId),
          episodeLabel: yr ? `${yr} • 1080p` : '1080p Full HD',
          isNew: Number(yr) >= 2025,
          releaseDate: yr || '2026',
          genres: Array.isArray(m?.genres) && m.genres.length > 0 ? m.genres.slice(0, 5) : ['Film'],
          year: yr || undefined,
        });
      }
    }
    return out;
  }

  const genreSlugs = genre
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && YTS_GENRE_MAP[s]);

  if (genreSlugs.length > 0) {
    const ytsGenre = YTS_GENRE_MAP[genreSlugs[0]];
    const [pA, pB] = await Promise.allSettled([
      fetchYtsList(
        `genre=${encodeURIComponent(ytsGenre)}&sort_by=download_count&minimum_rating=6&limit=50&page=${page}`,
        4 * 60 * 1000,
        2008
      ),
      page === 1
        ? fetchYtsList(
            `genre=${encodeURIComponent(ytsGenre)}&query_term=2025&sort_by=download_count&minimum_rating=5.8&limit=25`,
            4 * 60 * 1000,
            2024
          )
        : Promise.resolve([]),
    ]);
    const listA = pA.status === 'fulfilled' ? pA.value : [];
    const listB = pB.status === 'fulfilled' ? pB.value : [];
    return mergeInterleaved([listB, listA], 80);
  }

  if (region === 'modern') {
    const [y26, y25, y24] = await Promise.allSettled([
      fetchYtsList(`query_term=2026&sort_by=download_count&minimum_rating=6&limit=40&page=${page}`, 3 * 60 * 1000, 2026),
      fetchYtsList(`query_term=2025&sort_by=download_count&minimum_rating=6&limit=45&page=${page}`, 3 * 60 * 1000, 2025),
      fetchYtsList(`query_term=2024&sort_by=download_count&minimum_rating=6&limit=45&page=${page}`, 5 * 60 * 1000, 2024),
    ]);
    return mergeInterleaved(
      [
        y26.status === 'fulfilled' ? y26.value : [],
        y25.status === 'fulfilled' ? y25.value : [],
        y24.status === 'fulfilled' ? y24.value : [],
      ],
      110
    );
  }

  if (region === 'asian') {
    const [p1, p2, p3, sKor, sJpn, sInd, sChn] = await Promise.allSettled([
      fetchYtsList(`sort_by=download_count&minimum_rating=6&limit=50&page=${page}`, 6 * 60 * 1000, 2005),
      fetchYtsList(`sort_by=download_count&minimum_rating=6&limit=50&page=${page + 1}`, 6 * 60 * 1000, 2005),
      fetchYtsList(`sort_by=like_count&minimum_rating=6.5&limit=50&page=${page}`, 6 * 60 * 1000, 2005),
      fetchYtsList('query_term=korea&sort_by=download_count&minimum_rating=6&limit=25', 8 * 60 * 1000, 2008),
      fetchYtsList('query_term=tokyo&sort_by=download_count&minimum_rating=6&limit=25', 8 * 60 * 1000, 2008),
      fetchYtsList('query_term=raid&sort_by=download_count&minimum_rating=6&limit=20', 8 * 60 * 1000, 2008),
      fetchYtsList('query_term=shaolin&sort_by=download_count&minimum_rating=6&limit=20', 8 * 60 * 1000, 2005),
    ]);
    const rawPool = [
      ...(p1.status === 'fulfilled' ? p1.value : []),
      ...(p2.status === 'fulfilled' ? p2.value : []),
      ...(p3.status === 'fulfilled' ? p3.value : []),
    ];
    const strictAsian = rawPool.filter((c) => c.language && ASIAN_LANGS.has(c.language));
    const extras = [
      ...(sKor.status === 'fulfilled' ? sKor.value : []),
      ...(sJpn.status === 'fulfilled' ? sJpn.value : []),
      ...(sInd.status === 'fulfilled' ? sInd.value : []),
      ...(sChn.status === 'fulfilled' ? sChn.value : []),
    ].filter((c) => (c.language && ASIAN_LANGS.has(c.language)) || /busan|parasite|raid|tokyo|godzilla|ip man|shaolin|kung fu|samurai|ninja|suzume|exhuma|roundup/i.test(c.title));
    return mergeInterleaved([strictAsian, extras], 80);
  }

  if (region === 'europe') {
    const [p1, p2, p3] = await Promise.allSettled([
      fetchYtsList(`sort_by=download_count&minimum_rating=6&limit=50&page=${page}`, 6 * 60 * 1000, 2008),
      fetchYtsList(`sort_by=download_count&minimum_rating=6&limit=50&page=${page + 1}`, 6 * 60 * 1000, 2008),
      fetchYtsList(`sort_by=like_count&minimum_rating=6.5&limit=50&page=${page}`, 6 * 60 * 1000, 2008),
    ]);
    const pool = [
      ...(p1.status === 'fulfilled' ? p1.value : []),
      ...(p2.status === 'fulfilled' ? p2.value : []),
      ...(p3.status === 'fulfilled' ? p3.value : []),
    ];
    const euro = pool.filter((c) => c.language && EUROPE_LANGS.has(c.language));
    return euro.length >= 12 ? euro : mergeInterleaved([euro, pool], 60);
  }

  if (region === 'popular' || region === 'classic') {
    const [y23, y22, y21, likes] = await Promise.allSettled([
      fetchYtsList(`query_term=2023&sort_by=download_count&minimum_rating=6&limit=40&page=${page}`, 6 * 60 * 1000, 2023),
      fetchYtsList(`query_term=2022&sort_by=download_count&minimum_rating=6&limit=40&page=${page}`, 6 * 60 * 1000, 2022),
      fetchYtsList(`query_term=2021&sort_by=download_count&minimum_rating=6&limit=40&page=${page}`, 6 * 60 * 1000, 2021),
      fetchYtsList(`sort_by=like_count&minimum_rating=6.8&limit=40&page=${page}`, 6 * 60 * 1000, 2015),
    ]);
    return mergeInterleaved(
      [
        y23.status === 'fulfilled' ? y23.value : [],
        y22.status === 'fulfilled' ? y22.value : [],
        y21.status === 'fulfilled' ? y21.value : [],
        likes.status === 'fulfilled' ? likes.value : [],
      ],
      110
    );
  }

  if (region === 'hollywood') {
    const [y25, y24, pop1, pop2] = await Promise.allSettled([
      fetchYtsList(`query_term=2025&sort_by=download_count&minimum_rating=6&limit=35&page=${page}`, 4 * 60 * 1000, 2025),
      fetchYtsList(`query_term=2024&sort_by=download_count&minimum_rating=6&limit=35&page=${page}`, 4 * 60 * 1000, 2024),
      fetchYtsList(`sort_by=download_count&minimum_rating=6.5&limit=50&page=${page}`, 5 * 60 * 1000, 2012),
      fetchYtsList(`sort_by=like_count&minimum_rating=6.8&limit=40&page=${page}`, 5 * 60 * 1000, 2012),
    ]);
    const enOnly = (arr: WorldMovieCard[]) => arr.filter((c) => !c.language || c.language === 'en');
    return mergeInterleaved(
      [
        enOnly(y25.status === 'fulfilled' ? y25.value : []),
        enOnly(y24.status === 'fulfilled' ? y24.value : []),
        enOnly(pop1.status === 'fulfilled' ? pop1.value : []),
        enOnly(pop2.status === 'fulfilled' ? pop2.value : []),
      ],
      120
    );
  }

  // Default All Films catalog: rich mix of 2026 + 2025 + 2024 + 2023 + top global blockbusters (120+ items on page 1!)
  if (page === 1) {
    const [y26, y25, y24, y23, pop1, pop2] = await Promise.allSettled([
      fetchYtsList('query_term=2026&sort_by=download_count&minimum_rating=6&limit=25&page=1', 3 * 60 * 1000, 2026),
      fetchYtsList('query_term=2025&sort_by=download_count&minimum_rating=6&limit=40&page=1', 3 * 60 * 1000, 2025),
      fetchYtsList('query_term=2024&sort_by=download_count&minimum_rating=6&limit=40&page=1', 4 * 60 * 1000, 2024),
      fetchYtsList('query_term=2023&sort_by=download_count&minimum_rating=6&limit=30&page=1', 6 * 60 * 1000, 2023),
      fetchYtsList('sort_by=download_count&minimum_rating=6.5&limit=50&page=1', 5 * 60 * 1000, 2012),
      fetchYtsList('sort_by=download_count&minimum_rating=6.5&limit=50&page=2', 5 * 60 * 1000, 2012),
    ]);
    return mergeInterleaved(
      [
        y25.status === 'fulfilled' ? y25.value : [],
        y26.status === 'fulfilled' ? y26.value : [],
        y24.status === 'fulfilled' ? y24.value : [],
        pop1.status === 'fulfilled' ? pop1.value : [],
        y23.status === 'fulfilled' ? y23.value : [],
        pop2.status === 'fulfilled' ? pop2.value : [],
      ],
      140
    );
  }

  const [popPage, likesPage] = await Promise.allSettled([
    fetchYtsList(`sort_by=download_count&minimum_rating=6&limit=50&page=${page + 1}`, 5 * 60 * 1000, 2008),
    fetchYtsList(`sort_by=like_count&minimum_rating=6.5&limit=40&page=${page}`, 5 * 60 * 1000, 2008),
  ]);
  return mergeInterleaved(
    [
      popPage.status === 'fulfilled' ? popPage.value : [],
      likesPage.status === 'fulfilled' ? likesPage.value : [],
    ],
    90
  );
}

// Legacy Archive.org fallback ONLY for old bookmarked ia-* watch history items
async function fetchLegacyArchiveMovieDetail(rawId: string): Promise<WorldMovieDetail | null> {
  const identifier = extractArchiveIdentifier(rawId);
  if (!identifier) return null;
  const json = await fetchJsonFast<any>(
    `${ARCHIVE_METADATA_URL}/${encodeURIComponent(identifier)}`,
    5000
  );
  const meta = json?.metadata;
  if (!meta?.title) return null;

  const title = stripHtmlTags(meta.title);
  const year = extractYear(meta.year || meta.date || title);
  const files = Array.isArray(json.files) ? json.files : [];
  const mp4 = files.find(
    (f: any) => /\.mp4$/i.test(String(f?.name || '')) && !String(f?.name || '').startsWith('__ia_')
  );
  const servers: WorldMovieDetail['servers'] = [];
  if (mp4?.name) {
    const encodedPath = String(mp4.name)
      .split('/')
      .map((s) => encodeURIComponent(s))
      .join('/');
    servers.push({
      name: 'Server Utama Direct (1080p Full HD)',
      url: `https://archive.org/download/${encodeURIComponent(identifier)}/${encodedPath}`,
      quality: '1080p Full HD',
      streamType: 'mp4',
    });
  }
  servers.push({
    name: 'Official Embed Player HD',
    url: `https://archive.org/embed/${encodeURIComponent(identifier)}`,
    quality: 'HD Auto',
    streamType: 'embed',
  });

  const fullId = `ia-${identifier}`;
  const poster = `https://archive.org/services/img/${encodeURIComponent(identifier)}`;
  const related = await browseWorldMovies({ page: 1 }).catch(() => []);
  return {
    id: fullId,
    identifier,
    type: 'movie',
    title: year && !title.includes(year) ? `${title} (${year})` : title,
    altTitle: year || 'Film',
    poster,
    backdrop: poster,
    hasWideBanner: false,
    rating: deterministicRating(identifier),
    status: '1080p Full HD',
    studio: stripHtmlTags(meta.creator || meta.publisher || 'Cinema Studio').slice(0, 60),
    duration: stripHtmlTags(meta.runtime || 'Full Movie'),
    released: year || 'Full HD',
    synopsis:
      stripHtmlTags(meta.description || '').slice(0, 800) ||
      `Saksikan film ${title} kualitas Full HD di ZoneStream.`,
    genres: ['Film'],
    episodes: [
      {
        episodeId: fullId,
        title: `${title} — Full Movie 1080p`,
        episodeNumber: 'Full',
        releaseDate: year || 'Full HD',
      },
    ],
    servers,
    seasons: related.slice(0, 12),
  };
}

export async function fetchWorldMovieDetail(
  rawId: string,
  options?: { skipRelated?: boolean }
): Promise<WorldMovieDetail | null> {
  if (/^ia-/i.test(String(rawId || '').trim())) {
    return fetchLegacyArchiveMovieDetail(rawId);
  }

  const imdbId = extractMovieImdbId(rawId);
  if (!imdbId) return null;

  const cached = detailCache.get(imdbId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const [ytsDetRes, cmMetaRes] = await Promise.allSettled([
    fetchYtsApi<any>(`/movie_details.json?imdb_id=${encodeURIComponent(imdbId)}&with_cast=true`),
    fetchCinemetaMeta(imdbId),
  ]);

  const ytsMovie =
    ytsDetRes.status === 'fulfilled' && ytsDetRes.value?.data?.movie?.title
      ? ytsDetRes.value.data.movie
      : null;
  const cmMeta = cmMetaRes.status === 'fulfilled' ? cmMetaRes.value : null;
  const cachedCard = movieCardRegistry.get(imdbId);

  const rawName = stripHtmlTags(
    ytsMovie?.title_english || ytsMovie?.title || cmMeta?.name || cachedCard?.title || ''
  );
  if (!rawName) return null;

  const year =
    String(ytsMovie?.year || '').trim() ||
    extractYear(cmMeta?.releaseInfo || cmMeta?.year || rawName) ||
    cachedCard?.year ||
    '';
  const cleanName = rawName.replace(/\s*\(\d{4}\)\s*$/, '').trim();
  const title = year && !cleanName.includes(year) ? `${cleanName} (${year})` : cleanName;

  const genres: string[] = Array.isArray(ytsMovie?.genres) && ytsMovie.genres.length > 0
    ? ytsMovie.genres.map((g: any) => stripHtmlTags(g)).filter(Boolean).slice(0, 6)
    : Array.isArray(cmMeta?.genres) && cmMeta.genres.length > 0
    ? cmMeta.genres.map((g: any) => stripHtmlTags(g)).filter(Boolean).slice(0, 6)
    : cachedCard?.genres || ['Film', 'Action'];

  const directorList = Array.isArray(cmMeta?.director)
    ? cmMeta.director.map((d: any) => stripHtmlTags(d)).filter(Boolean)
    : [];
  const castFromYts = Array.isArray(ytsMovie?.cast)
    ? ytsMovie.cast.map((c: any) => stripHtmlTags(c?.name)).filter(Boolean).slice(0, 5)
    : [];
  const castFromCm = Array.isArray(cmMeta?.cast)
    ? cmMeta.cast.map((c: any) => stripHtmlTags(c)).filter(Boolean).slice(0, 5)
    : [];
  const castList = castFromCm.length > 0 ? castFromCm : castFromYts;

  const country = stripHtmlTags(cmMeta?.country || '');
  const runtimeNum = Number(ytsMovie?.runtime);
  const runtime =
    Number.isFinite(runtimeNum) && runtimeNum > 0
      ? `${runtimeNum} menit`
      : stripHtmlTags(cmMeta?.runtime || 'Full Movie');

  const ratingNum = Number(ytsMovie?.rating) || parseFloat(String(cmMeta?.imdbRating || ''));
  const rating =
    Number.isFinite(ratingNum) && ratingNum > 0 ? ratingNum.toFixed(1) : deterministicRating(imdbId);

  const rawDesc = stripHtmlTags(
    ytsMovie?.description_full || ytsMovie?.synopsis || cmMeta?.description || ''
  );
  const castLine = castList.length > 0 ? `\n\nPemeran: ${castList.join(', ')}.` : '';
  const synopsis =
    rawDesc.length > 15
      ? `${rawDesc}${castLine}`
      : `Saksikan film ${title} kualitas Full HD 1080p lancar anti error hanya di ZoneStream.${castLine}`;

  // Use the EXACT same poster URL as the Home/Catalog card for 100% consistency
  const ytsCover = String(ytsMovie?.large_cover_image || ytsMovie?.medium_cover_image || '').trim();
  const poster =
    cachedCard?.poster ||
    (ytsCover && /^https?:\/\//i.test(ytsCover) ? ytsCover : METAHUB_POSTER(imdbId));
  const backdrop =
    METAHUB_BACKDROP(imdbId) ||
    String(ytsMovie?.background_image_original || ytsMovie?.background_image || poster);

  const fullId = `mv-${imdbId}`;
  const tmdbId =
    cmMeta?.moviedb_id && /^\d+$/.test(String(cmMeta.moviedb_id))
      ? String(cmMeta.moviedb_id)
      : undefined;
  const servers = buildSandboxSafeFallbackServers(imdbId, tmdbId);

  const primaryGenreKey = genres[0]?.toLowerCase().replace(/\s+/g, '-') || '';
  const related = options?.skipRelated
    ? []
    : await browseWorldMovies({
        genre: YTS_GENRE_MAP[primaryGenreKey] ? primaryGenreKey : undefined,
        page: 1,
      }).catch(() => []);

  const detail: WorldMovieDetail = {
    id: fullId,
    identifier: imdbId,
    imdbId,
    tmdbId,
    type: 'movie',
    title,
    altTitle: [year, country].filter(Boolean).join(' • ') || 'Film Full HD 1080p',
    poster,
    backdrop,
    hasWideBanner: true,
    rating,
    status: '1080p Full HD',
    studio: directorList.join(', ') || country || 'Cinema Studio',
    duration: runtime,
    released: year || '2026',
    synopsis,
    genres,
    episodes: [
      {
        episodeId: fullId,
        title: `${title} — Full Movie 1080p`,
        episodeNumber: 'Full',
        releaseDate: year || '1080p Full HD',
      },
    ],
    servers,
    seasons: related.filter((r) => r.id !== fullId).slice(0, 12),
  };

  if (!options?.skipRelated) {
    detailCache.set(imdbId, {
      expiresAt: Date.now() + 20 * 60 * 1000,
      data: detail,
    });
  }
  return detail;
}
